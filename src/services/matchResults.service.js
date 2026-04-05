import { supabase } from "../db/supabase.js";
import { computeLeaderboardRanks } from "./rank.service.js";
import { getRankTierFromWins } from "./ranKTier.service.js";

function normalizeId(id) {
  return String(id || "").trim().toUpperCase() || null;
}

function normalizeName(name) {
  return String(name || "").trim() || null;
}

export async function saveMatchResult({
  gameType,
  roomId,
  winnerSymbol,
  winnerPlayerId,
  winnerName,
  loserPlayerId,
  loserName,
  playerXId,
  playerXName,
  playerDotId,
  playerDotName,
  resultType,
}) {
  if (!supabase) {
    console.warn("Supabase not configured. Skipping match result save.");
    return;
  }

  const payload = {
    game_type: gameType,
    room_id: roomId,
    winner_symbol: winnerSymbol,
    winner_player_id: normalizeId(winnerPlayerId),
    winner_name: normalizeName(winnerName),
    loser_player_id: normalizeId(loserPlayerId),
    loser_name: normalizeName(loserName),
    player_x_id: normalizeId(playerXId),
    player_x_name: normalizeName(playerXName),
    player_dot_id: normalizeId(playerDotId),
    player_dot_name: normalizeName(playerDotName),
    result_type: resultType,
  };

  const { error } = await supabase.from("match_results").insert(payload);

  if (error) {
    console.error("saveMatchResult error:", error.message, payload);
  }
}

export async function getRecentMatches(gameType, limit = 20) {
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("match_results")
    .select("*")
    .eq("game_type", gameType)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("getRecentMatches error:", error.message);
    return [];
  }

  return data ?? [];
}

export async function getLeaderboard(gameType, limit = 20) {
  if (!supabase) return [];

  try {
    const ranked = await computeLeaderboardRanks(gameType, limit);

    const playerIds = ranked.map((r) => r.player_id).filter(Boolean);

    if (!playerIds.length) return [];

    const { data: players, error } = await supabase
      .from("players")
      .select("id, last_rank, best_rank")
      .in("id", playerIds);

    if (error) {
      console.error("getLeaderboard player read error:", error.message);
      return ranked.slice(0, limit).map((row) => ({
        player_id: row.player_id,
        name: row.name,
        wins: row.wins,
        rank: row.rank,
        previous_rank: null,
        best_rank: null,
        rank_delta: null,
        rank_movement: "NEW",
        rank_movement_label: "NEW",
      }));
    }

    const playerMap = new Map(
      (players ?? []).map((p) => [String(p.id).trim().toUpperCase(), p])
    );

    return ranked.slice(0, limit).map((row) => {
      const player = playerMap.get(String(row.player_id).trim().toUpperCase());
      const previousRank = player?.last_rank ?? null;

      let rankMovement = "NEW";
      let rankMovementLabel = "NEW";
      let rankDelta = null;

      if (previousRank != null) {
        rankDelta = previousRank - row.rank;

        if (rankDelta > 0) {
          rankMovement = "UP";
          rankMovementLabel = `↑ ${rankDelta}`;
        } else if (rankDelta < 0) {
          rankMovement = "DOWN";
          rankMovementLabel = `↓ ${Math.abs(rankDelta)}`;
        } else {
          rankMovement = "SAME";
          rankMovementLabel = "—";
        }
      }

      const tier = getRankTierFromWins(row.wins);

      return {
        player_id: row.player_id,
        name: row.name,
        wins: row.wins,
        rank: row.rank,
        previous_rank: previousRank,
        best_rank: player?.best_rank ?? null,
        rank_delta: rankDelta,
        rank_movement: rankMovement,
        rank_movement_label: rankMovementLabel,

        //new rank tier info
        tier_key: tier.key,
  tier_label: tier.label,
  tier_short_label: tier.shortLabel,
      };
    });
  } catch (err) {
    console.error("getLeaderboard error:", err.message);
    return [];
  }
}