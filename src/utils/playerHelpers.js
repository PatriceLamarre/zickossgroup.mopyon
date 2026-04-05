import { sanitizeName } from "./names.js";

export function playersInfo(room) {
  return {
    X: {
      online: !!room.players.X.socketId,
      name: room.players.X.name || "X",
    },
    DOT: {
      online: !!room.players.DOT.socketId,
      name: room.players.DOT.name || "●",
    },
  };
}

export function attachPlayer(room, symbol, socketId, sessionId, playerId, name) {
  const safeName = sanitizeName(name) || "";
  const sid = String(sessionId || "").trim().toUpperCase();
  const pid = String(playerId || "").trim().toUpperCase();

  if (symbol === 1) {
    room.players.X.socketId = socketId;
    room.players.X.sessionId = sid;
    room.players.X.playerId = pid || null;
    room.players.X.lastSeen = Date.now();
    if (safeName) room.players.X.name = safeName;
  } else if (symbol === 2) {
    room.players.DOT.socketId = socketId;
    room.players.DOT.sessionId = sid;
    room.players.DOT.playerId = pid || null;
    room.players.DOT.lastSeen = Date.now();
    if (safeName) room.players.DOT.name = safeName;
  }
}

export function getPlayerBySession(room, sessionId) {
  if (!sessionId) return 0;

  const sid = String(sessionId).trim().toUpperCase();
  if (room.players.X.sessionId === sid) return 1;
  if (room.players.DOT.sessionId === sid) return 2;

  return 0;
}

export function reattachIfSessionMatches(
  room,
  symbol,
  socket,
  sessionId,
  playerId,
  name,
  sessions
) {
  const sid = String(sessionId || "").trim().toUpperCase();
  const pid = String(playerId || "").trim().toUpperCase();
  const safeName = sanitizeName(name) || "";

  if (symbol === 1) {
    room.players.X.socketId = socket.id;
    room.players.X.lastSeen = Date.now();
    room.players.X.sessionId = sid;
    room.players.X.playerId = pid || room.players.X.playerId || null;
    if (safeName) room.players.X.name = safeName;
  } else if (symbol === 2) {
    room.players.DOT.socketId = socket.id;
    room.players.DOT.lastSeen = Date.now();
    room.players.DOT.sessionId = sid;
    room.players.DOT.playerId = pid || room.players.DOT.playerId || null;
    if (safeName) room.players.DOT.name = safeName;
  }

  const sess = sessions.get(sid);
  if (sess) {
    sess.lastSeen = Date.now();
    if (pid) sess.playerId = pid;
  }
}

export function detachSocketFromRoom(room, socketId) {
  let changed = false;

  if (room.players.X.socketId === socketId) {
    room.players.X.socketId = null;
    room.players.X.lastSeen = Date.now();
    changed = true;
  }

  if (room.players.DOT.socketId === socketId) {
    room.players.DOT.socketId = null;
    room.players.DOT.lastSeen = Date.now();
    changed = true;
  }

  for (const [sid, sp] of room.spectatorSessions.entries()) {
    if (sp.socketId === socketId) {
      sp.socketId = null;
      sp.lastSeen = Date.now();
      changed = true;
    }
  }

  room.spectators = new Set(
    Array.from(room.spectatorSessions.values())
      .filter((v) => !!v.socketId)
      .map((v) => v.socketId)
  );

  return changed;
}