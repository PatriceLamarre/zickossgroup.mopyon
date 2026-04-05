export function getRankTierFromWins(wins) {
  const safeWins = Math.max(0, Number(wins || 0));

  if (safeWins >= 35) {
    return {
      key: "DIAMOND",
      label: "Diamond",
      shortLabel: "DIA",
      minWins: 35,
      maxWins: null,
    };
  }

  if (safeWins >= 20) {
    return {
      key: "PLATINUM",
      label: "Platinum",
      shortLabel: "PLAT",
      minWins: 20,
      maxWins: 34,
    };
  }

  if (safeWins >= 10) {
    return {
      key: "GOLD",
      label: "Gold",
      shortLabel: "GLD",
      minWins: 10,
      maxWins: 19,
    };
  }

  if (safeWins >= 5) {
    return {
      key: "SILVER",
      label: "Silver",
      shortLabel: "SLV",
      minWins: 5,
      maxWins: 9,
    };
  }

  return {
    key: "BRONZE",
    label: "Bronze",
    shortLabel: "BRZ",
    minWins: 0,
    maxWins: 4,
  };
}