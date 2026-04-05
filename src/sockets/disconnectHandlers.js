import { rooms } from "../core/roomStore.js";
import { detachSocketFromRoom } from "../utils/playerHelpers.js";
import { emitGameUpdate } from "../utils/roomHelpers.js";

export function registerDisconnectHandlers(io, socket) {
  socket.on("disconnect", () => {
    for (const [roomId, room] of rooms.entries()) {
      const changed = detachSocketFromRoom(room, socket.id);
      if (changed) emitGameUpdate(io, roomId, room);
    }
  });
}