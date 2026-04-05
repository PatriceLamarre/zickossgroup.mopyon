import { BOARD_SIZE } from "../config/constants.js";
import { rooms } from "../core/roomStore.js";
import { sessions } from "../core/sessionStore.js";
import { sanitizeName } from "../utils/names.js";
import { playersInfo, attachPlayer } from "../utils/playerHelpers.js";
import { emitGameUpdate } from "../utils/roomHelpers.js";
import { upsertPlayer } from "../services/players.service.js";

function normalizePlayerId(playerId) {
  return String(playerId || "").trim().toUpperCase();
}

export function registerSessionHandlers(io, socket) {
  socket.on("resumeSession", async ({ sessionId, playerId, name }) => {
    const sid = String(sessionId || "").trim().toUpperCase();
    const sess = sessions.get(sid);

    if (!sess) {
      socket.emit("resumeFail", { message: "Session expired. Please rejoin." });
      return;
    }

    const room = rooms.get(sess.roomId);
    if (!room) {
      sessions.delete(sid);
      socket.emit("resumeFail", { message: "Room no longer exists. Please rejoin." });
      return;
    }

    const safeName = sanitizeName(name) || "Player";
    const safePlayerId =
      normalizePlayerId(playerId) || normalizePlayerId(sess.playerId);

    if (safePlayerId) {
      await upsertPlayer({ id: safePlayerId, displayName: safeName });
      sess.playerId = safePlayerId;
    }

    sess.lastSeen = Date.now();
    socket.join(room.roomId);

    if (sess.role === "PLAYER") {
      attachPlayer(room, sess.symbol, socket.id, sid, safePlayerId, safeName);

      socket.emit("resumeOk", {
        roomId: room.roomId,
        watchCode: room.watchCode,
        role: "PLAYER",
        symbol: sess.symbol,
        sessionId: sid,
        boardSize: BOARD_SIZE,
        gameType: room.gameType,
        board: room.board,
        currentTurn: room.currentTurn,
        winner: room.winner,
        lastMove: room.lastMove,
        winningCells: room.winningCells,
        moveCount: room.history.length,
        spectatorCount: room.spectators.size,
        history: room.history,
        players: playersInfo(room),
      });
    } else {
      room.spectatorSessions.set(sid, {
        socketId: socket.id,
        playerId: safePlayerId || null,
        lastSeen: Date.now(),
        name: safeName,
      });

      room.spectators.add(socket.id);

      socket.emit("resumeOk", {
        roomId: room.roomId,
        watchCode: room.watchCode,
        role: "SPECTATOR",
        symbol: 0,
        sessionId: sid,
        boardSize: BOARD_SIZE,
        gameType: room.gameType,
        board: room.board,
        currentTurn: room.currentTurn,
        winner: room.winner,
        lastMove: room.lastMove,
        winningCells: room.winningCells,
        moveCount: room.history.length,
        spectatorCount: room.spectators.size,
        history: room.history,
        players: playersInfo(room),
      });
    }

    emitGameUpdate(io, room.roomId, room);
  });
}