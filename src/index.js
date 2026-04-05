import http from "http";
import { Server } from "socket.io";

import app from "./app.js";
import { ENV } from "./config/env.js";
import { cleanupOldSessionsAndRooms } from "./core/cleanup.js";
import { registerSocketHandlers } from "./sockets/registerSocketHandlers.js";


const server = http.createServer(app);


const io = new Server(server, {
  cors: {
    origin: ENV.CLIENT_ORIGIN === "*" ? "*" : ENV.CLIENT_ORIGIN,
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"], 
});


registerSocketHandlers(io);


setInterval(cleanupOldSessionsAndRooms, 30 * 1000);


const PORT = process.env.PORT || ENV.PORT || 3001;


server.listen(PORT, () => {
  console.log(`🚀 Mopyon backend running on port ${PORT}`);
});


process.on("SIGINT", () => {
  console.log("🛑 Shutting down server...");
  process.exit(0);
});