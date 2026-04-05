export function getXPFromResult(resultType, isWinner) {
  if (resultType === "WIN") return isWinner ? 10 : 2;
  if (resultType === "DRAW_FULL" || resultType === "DRAW_EARLY") return 4;
  return 0;
}

export function getLevelFromXP(xp) {
  const safeXP = Math.max(0, Number(xp || 0));
  return Math.floor(safeXP / 50) + 1;
}

export function getLevelStartXP(level) {
  const safeLevel = Math.max(1, Number(level || 1));
  return (safeLevel - 1) * 50;
}

export function getNextLevelXP(level) {
  const safeLevel = Math.max(1, Number(level || 1));
  return safeLevel * 50;
}

export function getXPIntoCurrentLevel(xp) {
  const level = getLevelFromXP(xp);
  return Math.max(0, Number(xp || 0) - getLevelStartXP(level));
}

export function getXPNeededForCurrentLevel(level) {
  const safeLevel = Math.max(1, Number(level || 1));
  const start = getLevelStartXP(safeLevel);
  const end = getNextLevelXP(safeLevel);
  return end - start;
}

export function getTitleFromLevel(level) {
  const safeLevel = Math.max(1, Number(level || 1));

  if (safeLevel <= 1) return "Beginner";
  if (safeLevel === 2) return "Challenger";
  if (safeLevel === 3) return "Contender";
  if (safeLevel === 4) return "Strategist";
  return "Master";
}

export function buildProgression(xp) {
  const safeXP = Math.max(0, Number(xp || 0));
  const level = getLevelFromXP(safeXP);
  const title = getTitleFromLevel(level);
  const levelStartXP = getLevelStartXP(level);
  const nextLevelXP = getNextLevelXP(level);
  const xpIntoLevel = getXPIntoCurrentLevel(safeXP);
  const xpNeededForLevel = getXPNeededForCurrentLevel(level);
  const xpRemainingToNextLevel = Math.max(0, nextLevelXP - safeXP);
  const progressPercent =
    xpNeededForLevel > 0
      ? Number(((xpIntoLevel / xpNeededForLevel) * 100).toFixed(1))
      : 0;

  return {
    xp: safeXP,
    level,
    title,
    levelStartXP,
    nextLevelXP,
    xpIntoLevel,
    xpNeededForLevel,
    xpRemainingToNextLevel,
    progressPercent,
  };
}