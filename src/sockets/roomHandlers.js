import { BOARD_SIZE, DEFAULT_GAME_TYPE } from "../config/constants.js";
import { rooms, watchToRoom } from "../core/roomStore.js";
import { sessions } from "../core/sessionStore.js";
import { randomCode, randomSessionId } from "../utils/ids.js";
import { sanitizeName } from "../utils/names.js";
import { attachPlayer, playersInfo } from "../utils/playerHelpers.js";
import { emitGameUpdate } from "../utils/roomHelpers.js";
import { createMopyonRoom } from "../games/mopyon/roomFactory.js";
import { upsertPlayer } from "../services/players.service.js";

function normalizePlayerId(playerId) {
  return String(playerId || "").trim().toUpperCase();
}

export function registerRoomHandlers(io, socket) {
  socket.on("createRoom", async ({ playerId, name, gameType } = {}) => {
    let roomId = randomCode(5);
    while (rooms.has(roomId)) roomId = randomCode(5);

    let watchCode = randomCode(6);
    while (watchToRoom.has(watchCode)) watchCode = randomCode(6);

    const sessionId = randomSessionId();
    const safeName = sanitizeName(name) || "Player";
    const safePlayerId = normalizePlayerId(playerId);
    const selectedGameType = gameType || DEFAULT_GAME_TYPE;

    if (selectedGameType !== "mopyon") {
      socket.emit("errorMsg", { message: "Unsupported game type." });
      return;
    }

    if (safePlayerId) {
      await upsertPlayer({ id: safePlayerId, displayName: safeName });
    }

    const room = createMopyonRoom({
      roomId,
      watchCode,
      xSocketId: socket.id,
      xSessionId: sessionId,
      xPlayerId: safePlayerId,
      xName: safeName,
    });

    rooms.set(roomId, room);
    watchToRoom.set(watchCode, roomId);

    sessions.set(sessionId, {
      roomId,
      role: "PLAYER",
      symbol: 1,
      playerId: safePlayerId || null,
      createdAt: Date.now(),
      lastSeen: Date.now(),
    });

    socket.join(roomId);

    socket.emit("roomCreated", {
      roomId,
      watchCode,
      role: "PLAYER",
      symbol: 1,
      sessionId,
      boardSize: BOARD_SIZE,
      gameType: room.gameType,
      board: room.board,
      currentTurn: room.currentTurn,
      winner: room.winner,
      lastMove: room.lastMove,
      winningCells: room.winningCells,
      moveCount: room.history.length,
      history: room.history,
      players: playersInfo(room),
    });

    emitGameUpdate(io, roomId, room);
  });

  socket.on("joinRoom", async ({ roomId, playerId, name }) => {
    const code = String(roomId || "").trim().toUpperCase();
    const room = rooms.get(code);

    if (!room) {
      socket.emit("errorMsg", { message: "Room not found." });
      return;
    }

    const safeName = sanitizeName(name) || "Player";
    const safePlayerId = normalizePlayerId(playerId);
    const sessionId = randomSessionId();

    if (room.players.DOT.sessionId && !room.players.DOT.socketId) {
      socket.emit("errorMsg", { message: "Player slot reserved. Use your session to resume." });
      return;
    }

    if (room.players.DOT.socketId) {
      socket.emit("errorMsg", { message: "Room is full." });
      return;
    }

    if (safePlayerId) {
      await upsertPlayer({ id: safePlayerId, displayName: safeName });
    }

    attachPlayer(room, 2, socket.id, sessionId, safePlayerId, safeName);

    sessions.set(sessionId, {
      roomId: room.roomId,
      role: "PLAYER",
      symbol: 2,
      playerId: safePlayerId || null,
      createdAt: Date.now(),
      lastSeen: Date.now(),
    });

    socket.join(room.roomId);

    socket.emit("roomJoined", {
      roomId: room.roomId,
      watchCode: room.watchCode,
      role: "PLAYER",
      symbol: 2,
      sessionId,
      boardSize: BOARD_SIZE,
      gameType: room.gameType,
      board: room.board,
      currentTurn: room.currentTurn,
      winner: room.winner,
      lastMove: room.lastMove,
      winningCells: room.winningCells,
      moveCount: room.history.length,
      history: room.history,
      players: playersInfo(room),
    });

    emitGameUpdate(io, room.roomId, room);
  });

  socket.on("watchRoom", async ({ watchCode, playerId, name }) => {
    const wc = String(watchCode || "").trim().toUpperCase();
    if (!wc) {
      socket.emit("errorMsg", { message: "Watch code is required." });
      return;
    }

    const roomId = watchToRoom.get(wc);
    if (!roomId) {
      socket.emit("errorMsg", { message: "Watch code not found." });
      return;
    }

    const room = rooms.get(roomId);
    if (!room) {
      socket.emit("errorMsg", { message: "Room not found." });
      return;
    }

    const sessionId = randomSessionId();
    const safeName = sanitizeName(name) || "Player";
    const safePlayerId = normalizePlayerId(playerId);

    if (safePlayerId) {
      await upsertPlayer({ id: safePlayerId, displayName: safeName });
    }

    sessions.set(sessionId, {
      roomId: room.roomId,
      role: "SPECTATOR",
      symbol: 0,
      playerId: safePlayerId || null,
      createdAt: Date.now(),
      lastSeen: Date.now(),
    });

    room.spectatorSessions.set(sessionId, {
      socketId: socket.id,
      playerId: safePlayerId || null,
      lastSeen: Date.now(),
      name: safeName,
    });

    room.spectators.add(socket.id);

    socket.join(room.roomId);

    socket.emit("watchJoined", {
      roomId: room.roomId,
      watchCode: room.watchCode,
      role: "SPECTATOR",
      symbol: 0,
      sessionId,
      boardSize: BOARD_SIZE,
      gameType: room.gameType,
      board: room.board,
      currentTurn: room.currentTurn,
      winner: room.winner,
      lastMove: room.lastMove,
      winningCells: room.winningCells,
      moveCount: room.history.length,
      history: room.history,
      players: playersInfo(room),
    });

    emitGameUpdate(io, room.roomId, room);
  });
}