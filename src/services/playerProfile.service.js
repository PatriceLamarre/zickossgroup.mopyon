import { supabase } from "../db/supabase.js";
import { buildProgression } from "./playerProgression.service.js";
import { buildRankMovement, computeLeaderboardRanks } from "./rank.service.js";
import { getRankTierFromWins } from "./ranKTier.service.js";

export async function getPlayerProfile(playerId, gameType = "mopyon") {
  if (!supabase) {
    throw new Error("Supabase not configured.");
  }

  const safePlayerId = String(playerId || "").trim().toUpperCase();
  if (!safePlayerId) {
    throw new Error("playerId is required.");
  }

  const { data: player, error: playerError } = await supabase
    .from("players")
    .select("id, display_name, xp, level, title, last_rank, best_rank")
    .eq("id", safePlayerId)
    .single();

  if (playerError && playerError.code !== "PGRST116") {
    throw new Error(playerError.message);
  }

  const displayName = player?.display_name || "Unknown";
  const xp = Number(player?.xp || 0);
  const progression = buildProgression(xp);

  const { data: winRows, error: winsError } = await supabase
    .from("match_results")
    .select("id")
    .eq("game_type", gameType)
    .eq("winner_player_id", safePlayerId)
    .eq("result_type", "WIN");

  if (winsError) throw new Error(winsError.message);

  const { data: lossRows, error: lossesError } = await supabase
    .from("match_results")
    .select("id")
    .eq("game_type", gameType)
    .eq("loser_player_id", safePlayerId)
    .eq("result_type", "WIN");

  if (lossesError) throw new Error(lossesError.message);

  const { data: drawRows, error: drawsError } = await supabase
    .from("match_results")
    .select("id, winner_player_id, loser_player_id, player_x_id, player_dot_id")
    .eq("game_type", gameType)
    .in("result_type", ["DRAW_FULL", "DRAW_EARLY"])
    .or(
      `winner_player_id.eq.${safePlayerId},loser_player_id.eq.${safePlayerId},player_x_id.eq.${safePlayerId},player_dot_id.eq.${safePlayerId}`
    );

  if (drawsError) throw new Error(drawsError.message);

  const wins = winRows?.length || 0;
  const losses = lossRows?.length || 0;
  const draws = drawRows?.length || 0;
  const matches = wins + losses + draws;
  const winRate = matches > 0 ? Number(((wins / matches) * 100).toFixed(1)) : 0;

  const ranking = await computeLeaderboardRanks(gameType, 1000);
  const rankIndex = ranking.findIndex((r) => r.player_id === safePlayerId);
  const rank = rankIndex >= 0 ? rankIndex + 1 : null;

  const rankMovement = buildRankMovement(rank, player?.last_rank ?? null);

  const tier = getRankTierFromWins(wins);

  const { data: recentRows, error: recentError } = await supabase
    .from("match_results")
    .select(
      "winner_player_id, winner_name, loser_player_id, loser_name, player_x_id, player_x_name, player_dot_id, player_dot_name, result_type, created_at"
    )
    .eq("game_type", gameType)
    .or(
      `winner_player_id.eq.${safePlayerId},loser_player_id.eq.${safePlayerId},player_x_id.eq.${safePlayerId},player_dot_id.eq.${safePlayerId}`
    )
    .order("created_at", { ascending: false })
    .limit(5);

  if (recentError) throw new Error(recentError.message);

  return {
    player_id: safePlayerId,
    name: displayName,
    wins,
    losses,
    draws,
    matches,
    winRate,

    rank,
    lastRank: player?.last_rank ?? null,
    bestRank: player?.best_rank ?? null,
    rankDelta: rankMovement.rankDelta,
    rankMovement: rankMovement.rankMovement,
    rankMovementLabel: rankMovement.rankMovementLabel,

    xp: progression.xp,
    level: progression.level,
    title: progression.title,
    levelStartXP: progression.levelStartXP,
    nextLevelXP: progression.nextLevelXP,
    xpIntoLevel: progression.xpIntoLevel,
    xpNeededForLevel: progression.xpNeededForLevel,
    xpRemainingToNextLevel: progression.xpRemainingToNextLevel,
    progressPercent: progression.progressPercent,

    recentMatches: recentRows || [],

    //new rank tier info
    tier_key: tier.key,
  tier_label: tier.label,
  tier_short_label: tier.shortLabel,
  };
}