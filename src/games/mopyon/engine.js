import { WIN_LEN } from "../../config/constants.js";

export function makeEmptyBoard(size) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

function getLineCells(board, r, c, dr, dc, player) {
  const cells = [{ row: r, col: c }];

  let rr = r + dr;
  let cc = c + dc;
  while (
    rr >= 0 &&
    rr < board.length &&
    cc >= 0 &&
    cc < board.length &&
    board[rr][cc] === player
  ) {
    cells.push({ row: rr, col: cc });
    rr += dr;
    cc += dc;
  }

  rr = r - dr;
  cc = c - dc;
  while (
    rr >= 0 &&
    rr < board.length &&
    cc >= 0 &&
    cc < board.length &&
    board[rr][cc] === player
  ) {
    cells.unshift({ row: rr, col: cc });
    rr -= dr;
    cc -= dc;
  }

  return cells;
}

// exact 5
export function getWinningCells(board, r, c, player) {
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  for (const [dr, dc] of dirs) {
    const line = getLineCells(board, r, c, dr, dc, player);
    if (line.length === WIN_LEN) return line;
  }

  return null;
}

export function isDrawFull(board) {
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board.length; c++) {
      if (board[r][c] === 0) return false;
    }
  }
  return true;
}

export function isDrawEarly(_board) {
  return false;
}

export function resetMatchBoard(room, boardSize) {
  room.board = makeEmptyBoard(boardSize);
  room.currentTurn = 1;
  room.winner = 0;
  room.lastMove = null;
  room.winningCells = null;
  room.history = [];
  room.pendingUndoFrom = null;
}