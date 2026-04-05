import dotenv from "dotenv";

dotenv.config();

export const ENV = {
  PORT: Number(process.env.PORT || 3001),
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || "*",
  NODE_ENV: process.env.NODE_ENV || "development",

  BOARD_SIZE: Number(process.env.BOARD_SIZE || 15),
  WIN_LEN: Number(process.env.WIN_LEN || 5),
  DISCONNECT_GRACE_MS: Number(process.env.DISCONNECT_GRACE_MS || 120000),
  SESSION_TTL_MS: Number(process.env.SESSION_TTL_MS || 86400000),

  DEFAULT_GAME_TYPE: process.env.DEFAULT_GAME_TYPE || "mopyon",
};