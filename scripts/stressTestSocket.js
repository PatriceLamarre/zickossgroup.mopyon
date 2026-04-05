import { io } from "socket.io-client";
import dotenv from "dotenv";

dotenv.config();

const SERVER_URL = process.env.STRESS_SERVER_URL || "http://localhost:3001";

const CONCURRENT_ROOMS = 50;
const BOARD_SIZE = 15;
const MOVE_DELAY_MS = 35;
const ROOM_TIMEOUT_MS = 45000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makePlayer(index) {
  return {
    playerId: `STRESS_PLR_${index}`,
    name: `StressPlayer${index}`,
  };
}

function randomFreeCell(board) {
  const free = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) free.push({ row: r, col: c });
    }
  }
  if (!free.length) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function makeEmptyBoard(size = BOARD_SIZE) {
  return Array.from({ length: size }, () => Array(size).fill(0));
}

async function runRoom(roomIndex) {
  return new Promise((resolve) => {
    const playerA = makePlayer(roomIndex * 2 + 1);
    const playerB = makePlayer(roomIndex * 2 + 2);

    const socketA = io(SERVER_URL, {
      transports: ["websocket"],
      timeout: 8000,
      reconnection: false,
    });

    const socketB = io(SERVER_URL, {
      transports: ["websocket"],
      timeout: 8000,
      reconnection: false,
    });

    let finished = false;
    let roomId = "";
    let sessionA = "";
    let sessionB = "";
    let board = makeEmptyBoard();
    let currentTurn = 1;
    let winner = 0;
    let moves = 0;

    const cleanup = (result) => {
      if (finished) return;
      finished = true;

      try {
        socketA.disconnect();
      } catch {}

      try {
        socketB.disconnect();
      } catch {}

      resolve({
        roomIndex,
        roomId,
        moves,
        ...result,
      });
    };

    const timeout = setTimeout(() => {
      cleanup({ ok: false, reason: "timeout" });
    }, ROOM_TIMEOUT_MS);

    const maybePlay = async () => {
      if (finished || !roomId || winner !== 0) return;

      const activeSocket = currentTurn === 1 ? socketA : socketB;
      const activeSession = currentTurn === 1 ? sessionA : sessionB;
      const activePlayer = currentTurn === 1 ? playerA : playerB;

      const cell = randomFreeCell(board);
      if (!cell) return;

      await sleep(MOVE_DELAY_MS);

      activeSocket.emit("makeMove", {
        roomId,
        row: cell.row,
        col: cell.col,
        sessionId: activeSession,
        playerId: activePlayer.playerId,
        name: activePlayer.name,
      });
    };

    socketA.on("connect", () => {
      socketA.emit("createRoom", {
        playerId: playerA.playerId,
        name: playerA.name,
        gameType: "mopyon",
      });
    });

    socketA.on("roomCreated", (payload) => {
      roomId = payload.roomId;
      sessionA = payload.sessionId;
      board = payload.board || makeEmptyBoard();
      currentTurn = payload.currentTurn || 1;

      socketB.emit("joinRoom", {
        roomId,
        playerId: playerB.playerId,
        name: playerB.name,
      });
    });

    socketB.on("roomJoined", (payload) => {
      sessionB = payload.sessionId;
      board = payload.board || makeEmptyBoard();
      currentTurn = payload.currentTurn || 1;

      setTimeout(() => {
        maybePlay();
      }, MOVE_DELAY_MS);
    });

    const onGameUpdate = (payload) => {
      board = payload.board || board;
      currentTurn = payload.currentTurn || currentTurn;
      winner = payload.winner || 0;
      moves = payload.moveCount || moves;

      if (!finished && winner === 0) {
        maybePlay();
      }
    };

    socketA.on("gameUpdate", onGameUpdate);
    socketB.on("gameUpdate", onGameUpdate);

    socketA.on("gameOver", (payload) => {
      clearTimeout(timeout);
      cleanup({
        ok: true,
        winner: payload.winner,
        reason: payload.reason || "WIN",
      });
    });

    socketB.on("gameOver", (payload) => {
      clearTimeout(timeout);
      cleanup({
        ok: true,
        winner: payload.winner,
        reason: payload.reason || "WIN",
      });
    });

    socketA.on("errorMsg", (msg) => {
      console.log(`[Room ${roomIndex}] A error:`, msg?.message || msg);
    });

    socketB.on("errorMsg", (msg) => {
      console.log(`[Room ${roomIndex}] B error:`, msg?.message || msg);
    });

    socketA.on("connect_error", (err) => {
      clearTimeout(timeout);
      cleanup({ ok: false, reason: `socketA connect_error: ${err.message}` });
    });

    socketB.on("connect_error", (err) => {
      clearTimeout(timeout);
      cleanup({ ok: false, reason: `socketB connect_error: ${err.message}` });
    });
  });
}

async function main() {
  console.log(`Starting stress test on ${SERVER_URL}`);
  console.log(`Concurrent rooms: ${CONCURRENT_ROOMS}`);

  const startedAt = Date.now();

  const results = await Promise.all(
    Array.from({ length: CONCURRENT_ROOMS }, (_, i) => runRoom(i + 1))
  );

  const durationMs = Date.now() - startedAt;

  const okCount = results.filter((r) => r.ok).length;
  const failCount = results.length - okCount;

  console.log("\n=== STRESS TEST RESULT ===");
  console.log(`Total rooms: ${results.length}`);
  console.log(`Succeeded: ${okCount}`);
  console.log(`Failed: ${failCount}`);
  console.log(`Duration: ${durationMs} ms`);

  if (failCount > 0) {
    console.log("\nFailures:");
    for (const r of results.filter((x) => !x.ok)) {
      console.log(`- Room ${r.roomIndex}: ${r.reason}`);
    }
  }

  console.log("\nDetails:");
  for (const r of results) {
    console.log(
      `Room ${r.roomIndex} | ok=${r.ok} | roomId=${r.roomId || "-"} | winner=${r.winner ?? "-"} | moves=${r.moves ?? 0} | reason=${r.reason}`
    );
  }
}



main().catch((err) => {
  console.error("Stress test crashed:", err);
  process.exit(1);
});