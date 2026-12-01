const rooms = new Map();

function makeRoomId() {
  let id;
  do {
    id = String(Math.floor(100000 + Math.random() * 900000));
  } while (rooms.has(id));
  return id;
}

export function createRoom({ soupType, surface, bottom, hostId, hostName }) {
  const id = makeRoomId();
  const room = {
    id,
    soupType,
    surface,
    bottom,
    hostId,
    players: [{ id: hostId, name: hostName, role: "host" }],
    messages: [],
    status: "playing",
  };
  rooms.set(id, room);
  return room;
}

export function getRoom(id) {
  return rooms.get(id) || null;
}

export function joinRoom(id, { playerId, playerName }) {
  const room = rooms.get(id);
  if (!room) return { error: "房间不存在" };
  if (room.status === "ended") return { error: "房间已结束" };

  const existing = room.players.find((p) => p.id === playerId);
  if (!existing) {
    room.players.push({ id: playerId, name: playerName, role: "player" });
  }
  return { room };
}

export function addMessage(id, message) {
  const room = rooms.get(id);
  if (!room) return null;
  room.messages.push(message);
  return message;
}

export function leaveRoom(id, playerId) {
  const room = rooms.get(id);
  if (!room) return null;
  room.players = room.players.filter((p) => p.id !== playerId);
  if (room.players.length === 0) rooms.delete(id);
  return room;
}

/** 发给客户端时：非主持不带汤底（已揭底除外） */
export function publicRoom(room, forPlayerId) {
  const isHost = room.hostId === forPlayerId;
  const revealed = room.status === "revealed";
  return {
    id: room.id,
    soupType: room.soupType,
    surface: room.surface,
    bottom: isHost || revealed ? room.bottom : "",
    hostId: room.hostId,
    players: room.players,
    messages: room.messages,
    status: room.status,
    isHost,
  };
}

export function revealRoom(id) {
  const room = rooms.get(id);
  if (!room) return { error: "房间不存在" };
  if (room.status === "revealed") return { room };
  room.status = "revealed";
  return { room };
}