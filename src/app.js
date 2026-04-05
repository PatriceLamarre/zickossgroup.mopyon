import express from "express";
import cors from "cors";
import { ENV } from "./config/env.js";

import healthRoutes from "./routes/health.routes.js";
import leaderboardRoutes from "./routes/leaderboard.routes.js";
import playerProfileRoutes from "./routes/playerProfile.routes.js";

const app = express();


app.set("trust proxy", 1);


app.use(
  cors({
    origin: ENV.CLIENT_ORIGIN === "*" ? true : ENV.CLIENT_ORIGIN,
    methods: ["GET", "POST"],
    credentials: true,
  })
);


app.use(express.json());


app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "mopyon-backend" });
});

// ✅ API routes
app.use("/", healthRoutes);
app.use("/", leaderboardRoutes);
app.use("/players", playerProfileRoutes);


app.use((req, res) => {
  res.status(404).json({
    ok: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});


app.use((err, _req, res, _next) => {
  console.error("❌ Server error:", err);

  res.status(500).json({
    ok: false,
    message: "Internal server error",
  });
});

export default app;