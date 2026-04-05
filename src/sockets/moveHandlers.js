import { BOARD_SIZE } from "../config/constants.js";
import { rooms } from "../core/roomStore.js";
import { sessions } from "../core/sessionStore.js";
import { gameRegistry } from "../games/registry.js";
import {
  getPlayerBySession,
  reattachIfSessionMatches,
  playersInfo,
} from "../utils/playerHelpers.js";
import { emitGameUpdate } from "../utils/roomHelpers.js";
import { saveMatchResult } from "../services/matchResults.service.js";
import { upsertPlayer, addPlayerXP } from "../services/players.service.js";

import { syncRanks } from "../services/rank.service.js";

function normalizePlayerId(playerId) {
  return String(playerId || "").trim().toUpperCase();
}

export function registerMoveHandlers(io, socket) {
  socket.on("makeMove", async ({ roomId, row, col, sessionId, playerId, name }) => {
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
      socket.emit("errorMsg", { message: "Spectators cannot play." });
      return;
    }

    if (room.winner !== 0) {
      socket.emit("errorMsg", { message: "Game is over. Reset to play again." });
      return;
    }

    if (!room.players.X.socketId || !room.players.DOT.socketId) {
      socket.emit("errorMsg", { message: "Waiting for second player..." });
      return;
    }

    if (player !== room.currentTurn) {
      socket.emit("errorMsg", { message: "Not your turn." });
      return;
    }

    if (row < 0 || col < 0 || row >= BOARD_SIZE || col >= BOARD_SIZE) return;
    if (room.board[row][col] !== 0) return;

    room.pendingUndoFrom = null;
    room.board[row][col] = player;
    room.lastMove = { row, col, player };
    room.history.push({ row, col, player });

    const winCells = engine.getWinningCells(room.board, row, col, player);

    if (winCells) {
      room.winner = player;
      room.winningCells = winCells;

      const winnerName =
        player === 1 ? room.players.X.name || "X" : room.players.DOT.name || "●";
      const loserName =
        player === 1 ? room.players.DOT.name || "●" : room.players.X.name || "X";

      const winnerPlayerId =
        player === 1
          ? room.players.X.playerId || null
          : room.players.DOT.playerId || null;

      const loserPlayerId =
        player === 1
          ? room.players.DOT.playerId || null
          : room.players.X.playerId || null;

      const playerXId = room.players.X.playerId || null;
      const playerXName = room.players.X.name || "X";
      const playerDotId = room.players.DOT.playerId || null;
      const playerDotName = room.players.DOT.name || "●";

      //new
      emitGameUpdate(io, room.roomId, room);

      io.to(room.roomId).emit("gameOver", {
        winner: room.winner,
        winningCells: room.winningCells,
        reason: "WIN",
        message: `${winnerName} wins!`,
        players: playersInfo(room),
      });

      await saveMatchResult({
        gameType: room.gameType,
        roomId: room.roomId,
        winnerSymbol: player,
        winnerPlayerId,
        winnerName,
        loserPlayerId,
        loserName,
        playerXId,
        playerXName,
        playerDotId,
        playerDotName,
        resultType: "WIN",
      });

      if (winnerPlayerId) {
        await addPlayerXP({
          playerId: winnerPlayerId,
          displayName: winnerName,
          resultType: "WIN",
          isWinner: true,
        });
      }

      if (loserPlayerId) {
        await addPlayerXP({
          playerId: loserPlayerId,
          displayName: loserName,
          resultType: "WIN",
          isWinner: false,
        });
      }

      await syncRanks(room.gameType);

      
      return;
    }

    if (engine.isDrawEarly(room.board)) {
      room.winner = 3;
      room.winningCells = null;

      const playerXId = room.players.X.playerId || null;
      const playerXName = room.players.X.name || "X";
      const playerDotId = room.players.DOT.playerId || null;
      const playerDotName = room.players.DOT.name || "●";
      
      //new
      emitGameUpdate(io, room.roomId, room);

      io.to(room.roomId).emit("gameOver", {
        winner: 3,
        
        reason: "DRAW_EARLY",
        message: "Draw — no possible 5-in-a-row remains.",
        players: playersInfo(room),
      });

      await saveMatchResult({
        gameType: room.gameType,
        roomId: room.roomId,
        winnerSymbol: 0,
        winnerPlayerId: null,
        winnerName: null,
        loserPlayerId: null,
        loserName: null,
        playerXId,
        playerXName,
        playerDotId,
        playerDotName,
        resultType: "DRAW_EARLY",
      });

      if (playerXId) {
        await addPlayerXP({
          playerId: playerXId,
          displayName: playerXName,
          resultType: "DRAW_EARLY",
          isWinner: false,
        });
      }

      if (playerDotId) {
        await addPlayerXP({
          playerId: playerDotId,
          displayName: playerDotName,
          resultType: "DRAW_EARLY",
          isWinner: false,
        });
      }

      await syncRanks(room.gameType);

      
      return;
    }

    if (engine.isDrawFull(room.board)) {
      room.winner = 3;
      room.winningCells = null;

      const playerXId = room.players.X.playerId || null;
      const playerXName = room.players.X.name || "X";
      const playerDotId = room.players.DOT.playerId || null;
      const playerDotName = room.players.DOT.name || "●";

      //new
      emitGameUpdate(io, room.roomId, room);

      io.to(room.roomId).emit("gameOver", {
        winner: 3,
        reason: "DRAW_FULL",
        message: "Draw — board is full.",
        players: playersInfo(room),
      });

      await saveMatchResult({
        gameType: room.gameType,
        roomId: room.roomId,
        winnerSymbol: 0,
        winnerPlayerId: null,
        winnerName: null,
        loserPlayerId: null,
        loserName: null,
        playerXId,
        playerXName,
        playerDotId,
        playerDotName,
        resultType: "DRAW_FULL",
      });

      if (playerXId) {
        await addPlayerXP({
          playerId: playerXId,
          displayName: playerXName,
          resultType: "DRAW_FULL",
          isWinner: false,
        });
      }

      if (playerDotId) {
        await addPlayerXP({
          playerId: playerDotId,
          displayName: playerDotName,
          resultType: "DRAW_FULL",
          isWinner: false,
        });
      }

      await syncRanks(room.gameType);

      
      return;
    }

    room.currentTurn = room.currentTurn === 1 ? 2 : 1;
    emitGameUpdate(io, room.roomId, room);
  });
}