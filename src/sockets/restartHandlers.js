import { rooms } from "../core/roomStore.js";
import { sessions } from "../core/sessionStore.js";
import { gameRegistry } from "../games/registry.js";
import { getPlayerBySession, reattachIfSessionMatches } from "../utils/playerHelpers.js";
import { emitGameUpdate } from "../utils/roomHelpers.js";
import { BOARD_SIZE } from "../config/constants.js";
import { upsertPlayer } from "../services/players.service.js";

function normalizePlayerId(playerId) {
  return String(playerId || "").trim().toUpperCase();
}

export function registerRestartHandlers(io, socket) {
  socket.on("restartGame", async ({ roomId, sessionId, playerId, name }) => {
    const room = rooms.get(String(roomId || "").trim().toUpperCase());
    if (!room) return;

    const engine = gameRegistry[room.gameType];
    if (!engine) return;

    const safePlayerId = normalizePlayerId(playerId);
    const safeName = String(name || "").trim() || "Player";

    if (safePlayerId) {
      await upsertPlayer({ id: safePlayerId, displayName: safeName });
    }

    let player =
      room.players.X.socketId === socket.id
        ? 1
        : room.players.DOT.socketId === socket.id
        ? 2
        : 0;

    if (player === 0) {
      player = getPlayerBySession(room, sessionId);
      if (player !== 0) {
        reattachIfSessionMatches(
          room,
          player,
          socket,
          sessionId,
          safePlayerId,
          safeName,
          sessions
        );
      }
    }

    if (player === 0) {
      socket.emit("errorMsg", { message: "Spectators cannot reset." });
      return;
    }

    engine.resetMatchBoard(room, BOARD_SIZE);
    emitGameUpdate(io, room.roomId, room);
  });
}