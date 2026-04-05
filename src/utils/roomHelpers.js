import { playersInfo } from "./playerHelpers.js";

export function emitGameUpdate(io, roomId, room) {
  io.to(roomId).emit("gameUpdate", {
    roomId: room.roomId,
    watchCode: room.watchCode,
    gameType: room.gameType,

    board: room.board,
    currentTurn: room.currentTurn,
    winner: room.winner,
    lastMove: room.lastMove,
    winningCells: room.winningCells,
    moveCount: room.history.length,
    spectatorCount: room.spectators.size,

    players: playersInfo(room),
    // history: room.history,
  });
}