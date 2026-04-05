import { supabase } from "../db/supabase.js";
import {
  buildProgression,
  getXPFromResult,
} from "./playerProgression.service.js";

export async function upsertPlayer({ id, displayName }) {
  if (!supabase) {
    console.warn("Supabase not configured. Skipping player upsert.");
    return;
  }

  const playerId = String(id || "").trim().toUpperCase();
  const safeName = String(displayName || "").trim() || "Player";

  if (!playerId) return;

  const { data: existing } = await supabase
    .from("players")
    .select("xp")
    .eq("id", playerId)
    .single();

  const currentXP = Number(existing?.xp || 0);
  const progression = buildProgression(currentXP);

  const { error } = await supabase.from("players").upsert(
    {
      id: playerId,
      display_name: safeName,
      xp: currentXP,
      level: progression.level,
      title: progression.title,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" }
  );

  if (error) {
    console.error("upsertPlayer error:", error.message);
  }
}

export async function addPlayerXP({ playerId, displayName, resultType, isWinner }) {
  if (!supabase) {
    console.warn("Supabase not configured. Skipping XP update.");
    return null;
  }

  const safePlayerId = String(playerId || "").trim().toUpperCase();
  const safeName = String(displayName || "").trim() || "Player";

  if (!safePlayerId) return null;

  await upsertPlayer({ id: safePlayerId, displayName: safeName });

  const { data: existing, error: readError } = await supabase
    .from("players")
    .select("xp")
    .eq("id", safePlayerId)
    .single();

  if (readError) {
    console.error("addPlayerXP read error:", readError.message);
    return null;
  }

  const xpToAdd = getXPFromResult(resultType, isWinner);
  const nextXP = Number(existing?.xp || 0) + xpToAdd;
  const progression = buildProgression(nextXP);

  const { error: updateError } = await supabase
    .from("players")
    .update({
      display_name: safeName,
      xp: nextXP,
      level: progression.level,
      title: progression.title,
      updated_at: new Date().toISOString(),
    })
    .eq("id", safePlayerId);

  if (updateError) {
    console.error("addPlayerXP update error:", updateError.message);
    return null;
  }

  return {
    player_id: safePlayerId,
    xp: nextXP,
    level: progression.level,
    title: progression.title,
    gainedXP: xpToAdd,
  };
}