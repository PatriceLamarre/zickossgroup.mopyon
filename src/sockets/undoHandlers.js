import { rooms } from "../core/roomStore.js";
import { sessions } from "../core/sessionStore.js";
import { getPlayerBySession, reattachIfSessionMatches } from "../utils/playerHelpers.js";
import { emitGameUpdate } from "../utils/roomHelpers.js";
import { upsertPlayer } from "../services/players.service.js";

function normalizePlayerId(playerId) {
  return String(playerId || "").trim().toUpperCase();
}

export function registerUndoHandlers(io, socket) {
  socket.on("requestUndo", async ({ roomId, sessionId, playerId, name }) => {
    const room = rooms.get(String(roomId || "").trim().toUpperCase());
    if (!room) return;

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
      socket.emit("errorMsg", { message: "Spectators cannot undo." });
      return;
    }

    if (!room.players.X.socketId || !room.players.DOT.socketId) {
      socket.emit("errorMsg", { message: "Waiting for second player..." });
      return;
    }

    if (room.winner !== 0) {
      socket.emit("errorMsg", { message: "Undo not allowed after game ends." });
      return;
    }

    if (room.history.length === 0) {
      socket.emit("errorMsg", { message: "No moves to undo." });
      return;
    }

    if (room.pendingUndoFrom && room.pendingUndoFrom !== socket.id) {
      socket.emit("errorMsg", { message: "Undo already requested. Waiting for response." });
      return;
    }

    room.pendingUndoFrom = socket.id;
    const otherSocketId = player === 1 ? room.players.DOT.socketId : room.players.X.socketId;

    if (otherSocketId) {
      io.to(otherSocketId).emit("undoRequested", { from: player });
    }
  });

  socket.on("respondUndo", async ({ roomId, accept, sessionId, playerId, name }) => {
    const room = rooms.get(String(roomId || "").trim().toUpperCase());
    if (!room) return;

    const safePlayerId = normalizePlayerId(playerId);
    const safeName = String(name || "").trim() || "Player";

    if (safePlayerId) {
      await upsertPlayer({ id: safePlayerId, displayName: safeName });
    }

    let responder =
      room.players.X.socketId === socket.id
        ? 1
        : room.players.DOT.socketId === socket.id
        ? 2
        : 0;

    if (responder === 0) {
      responder = getPlayerBySession(room, sessionId);
      if (responder !== 0) {
        reattachIfSessionMatches(
          room,
          responder,
          socket,
          sessionId,
          safePlayerId,
          safeName,
          sessions
        );
      }
    }

    if (responder === 0) {
      socket.emit("errorMsg", { message: "Spectators cannot respond." });
      return;
    }

    if (!room.pendingUndoFrom) return;

    const requesterId = room.pendingUndoFrom;
    if (requesterId === socket.id) return;

    if (!accept) {
      io.to(requesterId).emit("undoResult", { ok: false, message: "Undo declined." });
      room.pendingUndoFrom = null;
      return;
    }

    const last = room.history.pop();
    if (!last) {
      io.to(requesterId).emit("undoResult", { ok: false, message: "Nothing to undo." });
      room.pendingUndoFrom = null;
      return;
    }

    room.board[last.row][last.col] = 0;
    room.winner = 0;
    room.winningCells = null;
    room.currentTurn = last.player;

    const prev = room.history.length ? room.history[room.history.length - 1] : null;
    room.lastMove = prev ? { row: prev.row, col: prev.col, player: prev.player } : null;

    room.pendingUndoFrom = null;

    io.to(requesterId).emit("undoResult", { ok: true, message: "Undo accepted." });
    emitGameUpdate(io, room.roomId, room);
  });
}