import { supabase } from "../db/supabase.js";

function normalizeId(id) {
  return String(id || "").trim().toUpperCase();
}

export async function computeLeaderboardRanks(gameType = "mopyon", limit = 1000) {
  if (!supabase) {
    throw new Error("Supabase not configured.");
  }

  const { data, error } = await supabase
    .from("match_results")
    .select("winner_player_id, winner_name")
    .eq("game_type", gameType)
    .eq("result_type", "WIN");

  if (error) {
    throw new Error(error.message);
  }

  const counts = new Map();

  for (const row of data ?? []) {
    const playerId = normalizeId(row.winner_player_id);
    const displayName = String(row.winner_name || "").trim() || "Unknown";

    if (!playerId) continue;

    if (!counts.has(playerId)) {
      counts.set(playerId, {
        player_id: playerId,
        name: displayName,
        wins: 0,
      });
    }

    const current = counts.get(playerId);
    current.wins += 1;
    if (displayName) current.name = displayName;
  }

  return Array.from(counts.values())
    .sort((a, b) => b.wins - a.wins)
    .slice(0, limit)
    .map((row, index) => ({
      ...row,
      rank: index + 1,
    }));
}

export async function syncRanks(gameType = "mopyon") {
  if (!supabase) {
    throw new Error("Supabase not configured.");
  }

  const leaderboard = await computeLeaderboardRanks(gameType);

  for (const row of leaderboard) {
    const { data: player, error: playerError } = await supabase
      .from("players")
      .select("last_rank, best_rank")
      .eq("id", row.player_id)
      .single();

    if (playerError && playerError.code !== "PGRST116") {
      console.error("syncRanks read error:", playerError.message);
      continue;
    }

    const previousRank = player?.last_rank ?? null;
    const bestRank = player?.best_rank ?? null;

    const nextBestRank =
      bestRank == null ? row.rank : Math.min(bestRank, row.rank);

    const { error: updateError } = await supabase
      .from("players")
      .update({
        last_rank: row.rank,
        best_rank: nextBestRank,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.player_id);

    if (updateError) {
      console.error("syncRanks update error:", updateError.message);
    }

    row.previous_rank = previousRank;
    row.rank_delta =
      previousRank == null ? null : previousRank - row.rank;
    row.best_rank = nextBestRank;
  }

  return leaderboard;
}

export function buildRankMovement(currentRank, previousRank) {
  if (currentRank == null) {
    return {
      currentRank: null,
      previousRank: previousRank ?? null,
      rankDelta: null,
      rankMovement: "NONE",
      rankMovementLabel: "—",
    };
  }

  if (previousRank == null) {
    return {
      currentRank,
      previousRank: null,
      rankDelta: null,
      rankMovement: "NEW",
      rankMovementLabel: "NEW",
    };
  }

  const delta = previousRank - currentRank;

  if (delta > 0) {
    return {
      currentRank,
      previousRank,
      rankDelta: delta,
      rankMovement: "UP",
      rankMovementLabel: `↑ ${delta}`,
    };
  }

  if (delta < 0) {
    return {
      currentRank,
      previousRank,
      rankDelta: delta,
      rankMovement: "DOWN",
      rankMovementLabel: `↓ ${Math.abs(delta)}`,
    };
  }

  return {
    currentRank,
    previousRank,
    rankDelta: 0,
    rankMovement: "SAME",
    rankMovementLabel: "—",
  };
}