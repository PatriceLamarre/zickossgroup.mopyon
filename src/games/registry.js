import {
  makeEmptyBoard,
  getWinningCells,
  isDrawFull,
  isDrawEarly,
  resetMatchBoard,
} from "./mopyon/engine.js";

export const gameRegistry = {
  mopyon: {
    gameType: "mopyon",
    makeEmptyBoard,
    getWinningCells,
    isDrawFull,
    isDrawEarly,
    resetMatchBoard,
  },
};