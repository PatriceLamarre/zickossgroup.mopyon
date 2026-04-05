import { registerSessionHandlers } from "./sessionHandlers.js";
import { registerRoomHandlers } from "./roomHandlers.js";
import { registerMoveHandlers } from "./moveHandlers.js";
import { registerUndoHandlers } from "./undoHandlers.js";
import { registerRestartHandlers } from "./restartHandlers.js";
import { registerDisconnectHandlers } from "./disconnectHandlers.js";

export function registerSocketHandlers(io) {
  io.on("connection", (socket) => {
    registerSessionHandlers(io, socket);
    registerRoomHandlers(io, socket);
    registerMoveHandlers(io, socket);
    registerUndoHandlers(io, socket);
    registerRestartHandlers(io, socket);
    registerDisconnectHandlers(io, socket);
  });
}