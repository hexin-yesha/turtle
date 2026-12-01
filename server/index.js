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

const PORT = process.env.PORT || 3001;
const app = express();
app.use(cors({ origin: true }));
app.get("/health", (_req, res) => res.json({ ok: true }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true },
});

let msgSeq = 1;

io.on("connection", (socket) => {
  let currentRoomId = null;

  socket.on("room:create", (payload, ack) => {
    const { soupType, surface, bottom, name } = payload || {};
    if (!soupType || !surface || !bottom || !name) {
      ack?.({ error: "参数不完整" });
      return;
    }
    const room = createRoom({
      soupType,
      surface,
      bottom,
      hostId: socket.id,
      hostName: name,
    });
    currentRoomId = room.id;
    socket.join(room.id);
    ack?.({ room: publicRoom(room, socket.id) });
  });

  socket.on("room:join", (payload, ack) => {
    const { roomId, name } = payload || {};
    if (!roomId || !name) {
      ack?.({ error: "参数不完整" });
      return;
    }
    const result = joinRoom(roomId, {
      playerId: socket.id,
      playerName: name,
    });
    if (result.error) {
      ack?.({ error: result.error });
      return;
    }
    currentRoomId = roomId;
    socket.join(roomId);
    const room = result.room;
    ack?.({ room: publicRoom(room, socket.id) });
    io.to(roomId).emit("room:players", room.players);
  });

  socket.on("chat:question", (payload, ack) => {
    const room = getRoom(currentRoomId);
    if (!room) {
      ack?.({ error: "不在房间内" });
      return;
    }
    const player = room.players.find((p) => p.id === socket.id);
    const message = {
      id: msgSeq++,
      type: "question",
      content: payload?.content || "",
      senderId: socket.id,
      senderName: player?.name || "玩家",
      role: player?.role || "player",
      replyTo: payload?.replyTo || null,
      createdAt: Date.now(),
    };
    addMessage(room.id, message);
    io.to(room.id).emit("chat:message", message);
    ack?.({ ok: true, message });
  });

  socket.on("chat:answer", (payload, ack) => {
    const room = getRoom(currentRoomId);
    if (!room) {
      ack?.({ error: "不在房间内" });
      return;
    }
    if (room.hostId !== socket.id) {
      ack?.({ error: "只有主持人可以回答" });
      return;
    }
    const message = {
      id: msgSeq++,
      type: "answer",
      content: payload?.content || "",
      senderId: socket.id,
      senderName: "主持人",
      role: "host",
      replyTo: payload?.replyTo || null,
      createdAt: Date.now(),
    };
    addMessage(room.id, message);
    io.to(room.id).emit("chat:message", message);
    ack?.({ ok: true, message });
  });

  socket.on("room:reveal", (_payload, ack) => {
    const room = getRoom(currentRoomId);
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
    if (!currentRoomId) return;
    const room = leaveRoom(currentRoomId, socket.id);
    if (room) {
      io.to(currentRoomId).emit("room:players", room.players);
    }
    currentRoomId = null;
  });
});

httpServer.listen(PORT, () => {
  console.log(`turtle server on http://localhost:${PORT}`);
});