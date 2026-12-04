import cors from "cors";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import {
  addMessage,
  createRoom,
  getRoom,
  joinRoom,
  leaveRoom,
  publicRoom,
  revealRoom,
} from "./rooms.js";
import {
  addSoup,
  getBankList,
  getSoupById,
  pickRandomSoup,
  removeSoup,
  updateSoup,
} from "./soups.js";

const PORT = process.env.PORT || 3001;
const app = express();
app.use(cors({ origin: true }));
app.get("/health", (_req, res) => res.json({ ok: true }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true },
});

let msgSeq = 1;

function pushSystem(roomId, content) {
  const room = getRoom(roomId);
  if (!room) return null;
  const message = {
    id: msgSeq++,
    type: "system",
    content,
    senderId: "",
    senderName: "",
    createdAt: Date.now(),
  };
  addMessage(roomId, message);
  io.to(roomId).emit("chat:message", message);
  return message;
}

function leaveCurrentRoom(socket) {
  const roomId = socket.data.roomId;
  if (!roomId) return;
  const room = getRoom(roomId);
  const name = room?.players.find((p) => p.id === socket.id)?.name || "有人";
  leaveRoom(roomId, socket.id);
  socket.leave(roomId);
  socket.data.roomId = null;
  const left = getRoom(roomId);
  if (!left) return;
  pushSystem(roomId, `${name} 退出了房间`);
  io.to(roomId).emit("room:players", left.players);
}

function makeChatMessage({ type, content, senderId, senderName, role, replyTo }) {
  const text = String(content || "").trim().slice(0, 800);
  if (!text) return { error: "内容不能为空" };
  return {
    message: {
      id: msgSeq++,
      type,
      content: text,
      senderId,
      senderName,
      role,
      replyTo: replyTo || null,
      createdAt: Date.now(),
    },
  };
}

function publishChat(room, message, ack) {
  addMessage(room.id, message);
  io.to(room.id).emit("chat:message", message);
  ack?.({ ok: true, message });
}

io.on("connection", (socket) => {
  socket.data.roomId = null;

  socket.on("room:create", (payload, ack) => {
    const { soupType, soupId, name } = payload || {};
    const hostName = String(name || "").trim();
    if (!hostName) {
      ack?.({ error: "参数不完整" });
      return;
    }
    const soup = soupId ? getSoupById(soupId) : pickRandomSoup(soupType);
    if (!soup) {
      ack?.({ error: soupId ? "题目不存在" : "没有可用的题目" });
      return;
    }
    leaveCurrentRoom(socket);
    const room = createRoom({
      soupType: soup.type || soupType,
      surface: soup.surface,
      bottom: soup.bottom,
      hostId: socket.id,
      hostName,
    });
    socket.data.roomId = room.id;
    socket.join(room.id);
    ack?.({ room: publicRoom(room, socket.id) });
  });

  socket.on("soups:list", (payload, ack) => {
    const type = payload?.type || "全部";
    ack?.({ list: getBankList(type) });
  });

  socket.on("soups:add", (payload, ack) => {
    const result = addSoup(payload || {});
    if (result.error) {
      ack?.({ error: result.error });
      return;
    }
    ack?.({ soup: result.soup });
  });

  socket.on("soups:update", (payload, ack) => {
    const result = updateSoup(payload || {});
    if (result.error) {
      ack?.({ error: result.error });
      return;
    }
    ack?.({ soup: result.soup });
  });

  socket.on("soups:remove", (payload, ack) => {
    const result = removeSoup(payload?.id);
    if (result?.error) {
      ack?.({ error: result.error });
      return;
    }
    ack?.({ ok: true });
  });

  socket.on("room:join", (payload, ack) => {
    const { roomId, name } = payload || {};
    const playerName = String(name || "").trim();
    if (!roomId || !playerName) {
      ack?.({ error: "参数不完整" });
      return;
    }
    leaveCurrentRoom(socket);
    const result = joinRoom(roomId, {
      playerId: socket.id,
      playerName,
    });
    if (result.error) {
      ack?.({ error: result.error });
      return;
    }
    socket.data.roomId = roomId;
    socket.join(roomId);
    const room = result.room;
    ack?.({ room: publicRoom(room, socket.id) });
    pushSystem(roomId, `${playerName} 加入了房间`);
    io.to(roomId).emit("room:players", room.players);
  });

  socket.on("room:leave", (_payload, ack) => {
    leaveCurrentRoom(socket);
    ack?.({ ok: true });
  });

  socket.on("chat:question", (payload, ack) => {
    const room = getRoom(socket.data.roomId);
    if (!room) {
      ack?.({ error: "不在房间内" });
      return;
    }
    const player = room.players.find((p) => p.id === socket.id);
    const result = makeChatMessage({
      type: "question",
      content: payload?.content,
      senderId: socket.id,
      senderName: player?.name || "玩家",
      role: player?.role || "player",
      replyTo: payload?.replyTo,
    });
    if (result.error) {
      ack?.({ error: result.error });
      return;
    }
    publishChat(room, result.message, ack);
  });

  socket.on("chat:answer", (payload, ack) => {
    const room = getRoom(socket.data.roomId);
    if (!room) {
      ack?.({ error: "不在房间内" });
      return;
    }
    if (room.hostId !== socket.id) {
      ack?.({ error: "只有主持人可以回答" });
      return;
    }
    const result = makeChatMessage({
      type: "answer",
      content: payload?.content,
      senderId: socket.id,
      senderName: "主持人",
      role: "host",
      replyTo: payload?.replyTo,
    });
    if (result.error) {
      ack?.({ error: result.error });
      return;
    }
    publishChat(room, result.message, ack);
  });

  socket.on("room:reveal", (_payload, ack) => {
    const room = getRoom(socket.data.roomId);
    if (!room) {
      ack?.({ error: "不在房间内" });
      return;
    }
    if (room.hostId !== socket.id) {
      ack?.({ error: "只有主持人可以揭底" });
      return;
    }
    const result = revealRoom(room.id);
    if (result.error) {
      ack?.({ error: result.error });
      return;
    }
    io.to(room.id).emit("room:reveal", {
      status: "revealed",
      bottom: room.bottom,
    });
    ack?.({ ok: true });
  });

  socket.on("disconnect", () => {
    leaveCurrentRoom(socket);
  });
});

httpServer.listen(PORT, () => {
  console.log(`turtle server on http://localhost:${PORT}`);
});