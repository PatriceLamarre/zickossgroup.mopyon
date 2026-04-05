import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

// ✅ ENV
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // IMPORTANT (not anon key)
);

// 🎯 CONFIG
const GAME_TYPE = "mopyon";
const TOTAL_MATCHES = 300;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// 👥 Fake players (stable IDs)
const players = [
  { id: "PLR_MICHAEL", name: "Michael" },
  { id: "PLR_MALIK", name: "Malik" },
  { id: "PLR_LUCAS", name: "Lucas" },
  { id: "PLR_MIA", name: "Mia" },
  { id: "PLR_NOAH", name: "Noah" },
  { id: "PLR_EMMA", name: "Emma" },
  { id: "PLR_LIAM", name: "Liam" },
  { id: "PLR_SOPHIA", name: "Sophia" },
  { id: "PLR_JAMES", name: "James" },
  { id: "PLR_ISABEL", name: "Isabel" },
  { id: "PLR_DAVID", name: "David" },
  { id: "PLR_CHLOE", name: "Chloe" },
];

// 🎲 helper
function randomInt(max) {
  return Math.floor(Math.random() * max);
}

function pickTwoDifferentPlayers() {
  let a = randomInt(players.length);
  let b = randomInt(players.length);

  while (b === a) {
    b = randomInt(players.length);
  }

  return [players[a], players[b]];
}

// 🧠 weighted winner (top players win more)
function pickWinner(p1, p2) {
  const strongPlayers = ["PLR_MICHAEL", "PLR_MALIK", "PLR_LUCAS"];

  const p1Strong = strongPlayers.includes(p1.id);
  const p2Strong = strongPlayers.includes(p2.id);

  if (p1Strong && !p2Strong) return p1;
  if (!p1Strong && p2Strong) return p2;

  return Math.random() > 0.5 ? p1 : p2;
}

// 🕒 random date across the last 7 days
function randomCreatedAtWithinLastSevenDays() {
  const now = Date.now();
  const offset = Math.floor(Math.random() * SEVEN_DAYS_MS);
  return new Date(now - offset).toISOString();
}

// 🚀 MAIN
async function seedMatches() {
  console.log("🚀 Seeding matches across last 7 days...");

  const rows = [];

  for (let i = 0; i < TOTAL_MATCHES; i++) {
    const [p1, p2] = pickTwoDifferentPlayers();
    const winner = pickWinner(p1, p2);
    const loser = winner.id === p1.id ? p2 : p1;

    const isDraw = Math.random() < 0.1; // 10% draws

    rows.push({
      game_type: GAME_TYPE,
      room_id: `SIM${i}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      winner_symbol: isDraw ? 0 : Math.random() > 0.5 ? 1 : 2,

      winner_player_id: isDraw ? null : winner.id,
      winner_name: isDraw ? null : winner.name,

      loser_player_id: isDraw ? null : loser.id,
      loser_name: isDraw ? null : loser.name,

      result_type: isDraw ? "DRAW_FULL" : "WIN",
      created_at: randomCreatedAtWithinLastSevenDays(),
    });
  }

  const { error } = await supabase.from("match_results").insert(rows);

  if (error) {
    console.error("❌ Error inserting matches:", error.message);
  } else {
    console.log(`✅ ${TOTAL_MATCHES} matches inserted successfully across the last 7 days`);
  }
}

seedMatches();