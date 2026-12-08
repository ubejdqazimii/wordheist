// Ranks are zero-based within one prompt. Tied entries use the first rank
// in their frequency group, so their spelling never decides the payout.
export function cashAtRank(rank: number, rarestRank: number) {
  return rarestRank === 0 ? 1 : 1 + Math.round((999 * rank) / rarestRank);
}

// Rarity rank counts strictly rarer entries; aliases are never extra entries.
export function rarityGroup(
  poolSize: number,
  firstRank: number,
  groupSize: number,
) {
  return {
    rarityRank: poolSize - firstRank - groupSize + 1,
    tied: groupSize > 1,
  };
}

const ordinals = new Intl.PluralRules("en", { type: "ordinal" });
const suffixes: Record<string, string> = { one: "st", two: "nd", few: "rd" };
export function rarityText(rank: number, tied: boolean, poolSize: number) {
  const ordinal =
    rank.toLocaleString("en-US") + (suffixes[ordinals.select(rank)] ?? "th");
  const position = rank === 1 ? "rarest" : ordinal + " rarest";
  const label = tied
    ? "Tied for " + position
    : rank === 1
      ? "Rarest"
      : position;
  return label + " of " + poolSize.toLocaleString("en-US");
}
