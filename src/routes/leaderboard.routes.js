import { Router } from "express";
import {
  getLeaderboard,
  getRecentMatches,
} from "../services/matchResults.service.js";

const router = Router();

router.get("/leaderboard/:gameType", async (req, res) => {
  const { gameType } = req.params;
  const limit = Number(req.query.limit || 20);

  const data = await getLeaderboard(gameType, limit);

  res.json({
    ok: true,
    gameType,
    data,
  });
});

router.get("/matches/:gameType/recent", async (req, res) => {
  const { gameType } = req.params;
  const limit = Number(req.query.limit || 20);

  const data = await getRecentMatches(gameType, limit);

  res.json({
    ok: true,
    gameType,
    data,
  });
});

export default router;