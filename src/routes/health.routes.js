import { Router } from "express";
import { rooms } from "../core/roomStore.js";
import { sessions } from "../core/sessionStore.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    ok: true,
    rooms: rooms.size,
    sessions: sessions.size,
    uptime: process.uptime(),
  });
});

export default router;