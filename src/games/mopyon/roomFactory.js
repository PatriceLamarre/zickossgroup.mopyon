import { BOARD_SIZE } from "../../config/constants.js";
import { makeEmptyBoard } from "./engine.js";

function normalizePlayerId(playerId) {
  return String(playerId || "").trim().toUpperCase();
}

export function createMopyonRoom({
  roomId,
  watchCode,
  xSocketId,
  xSessionId,
  xPlayerId,
  xName,
}) {
  return {
    roomId,
    watchCode,
    gameType: "mopyon",

    board: makeEmptyBoard(BOARD_SIZE),

    players: {
      X: {
        socketId: xSocketId,
        sessionId: xSessionId,
        playerId: normalizePlayerId(xPlayerId) || null,
        lastSeen: Date.now(),
        name: xName,
      },
      DOT: {
        socketId: null,
        sessionId: null,
        playerId: null,
        lastSeen: null,
        name: "",
      },
    },

    spectators: new Set(),
    spectatorSessions: new Map(),

    currentTurn: 1,
    winner: 0,
    lastMove: null,
    winningCells: null,
    history: [],
    pendingUndoFrom: null,
    createdAt: Date.now(),
  };
}