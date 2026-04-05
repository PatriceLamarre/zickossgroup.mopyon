import { DISCONNECT_GRACE_MS, SESSION_TTL_MS } from "../config/constants.js";
import { rooms, watchToRoom } from "./roomStore.js";
import { sessions } from "./sessionStore.js";

function shouldDeleteRoom(room) {
  const now = Date.now();

  const xGone =
    !room.players.X.socketId &&
    (!room.players.X.lastSeen || now - room.players.X.lastSeen > DISCONNECT_GRACE_MS);

  const oGone =
    !room.players.DOT.socketId &&
    (!room.players.DOT.lastSeen || now - room.players.DOT.lastSeen > DISCONNECT_GRACE_MS);

  let spectatorsGone = true;

  for (const sp of room.spectatorSessions.values()) {
    if (sp.socketId) {
      spectatorsGone = false;
      break;
    }
    if (now - (sp.lastSeen || 0) <= DISCONNECT_GRACE_MS) {
      spectatorsGone = false;
      break;
    }
  }

  return xGone && oGone && spectatorsGone;
}

export function cleanupOldSessionsAndRooms() {
  const now = Date.now();

  for (const [sid, s] of sessions.entries()) {
    const age = now - (s.createdAt || now);
    const idle = now - (s.lastSeen || now);
    if (age > SESSION_TTL_MS || idle > SESSION_TTL_MS) {
      sessions.delete(sid);
    }
  }

  for (const [roomId, room] of rooms.entries()) {
    if (shouldDeleteRoom(room)) {
      rooms.delete(roomId);
      watchToRoom.delete(room.watchCode);

      for (const [sid, s] of sessions.entries()) {
        if (s.roomId === roomId) sessions.delete(sid);
      }
    }
  }
}