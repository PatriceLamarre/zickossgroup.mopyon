import express from "express";
import { getPlayerProfile } from "../services/playerProfile.service.js";

const router = express.Router();

router.get("/:playerId/profile", async (req, res) => {
  try {
    const { playerId } = req.params;
    const gameType = String(req.query.gameType || "mopyon");

    const data = await getPlayerProfile(playerId, gameType);

    res.json({
      ok: true,
      data,
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: error.message || "Could not load player profile.",
    });
  }
});

export default router;