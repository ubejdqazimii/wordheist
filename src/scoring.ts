// Ranks are zero-based within one prompt. Tied entries use the first rank
// in their frequency group, so their spelling never decides the payout.
export function cashAtRank(rank: number, rarestRank: number) {
  return rarestRank === 0 ? 1 : 1 + Math.round((999 * rank) / rarestRank);
}
