import { answerKey, categoryAnswer } from "./categories.ts";
import {
  heists,
  dailyRun,
  bonusRun,
  letterHeists,
  matches,
  ruleText,
  type Vault,
} from "./puzzles.ts";
import { cashAtRank, rarityGroup } from "./scoring.ts";
export const tiers = [
  { name: "Common", legacyCash: 100 },
  { name: "Uncommon", legacyCash: 250 },
  { name: "Rare", legacyCash: 500 },
  { name: "Exceptional", legacyCash: 1000 },
] as const;
export const money = (cash: number) => "$" + cash.toLocaleString("en-US");
type Reward = { tier: number; cash: number; rarityRank: number; tied: boolean };
export type Bank = Map<string, Reward>;
export type Answer = Reward & { word: string };
export type BankFile = {
  vaults: string[][];
  cutoffs: number[][];
  frequencyCounts: number[][];
};
export function readBanks(file: BankFile, previousRounds = 0): Bank[] {
  return file.vaults.map((pools, slot) => {
    const bank: Bank = new Map();
    const counts = file.frequencyCounts[slot];
    const rarestRank = counts
      .slice(0, -1)
      .reduce((sum, count) => sum + count, 0);
    const size = rarestRank + counts[counts.length - 1];
    let group = 0;
    let firstRank = 0;
    pools.forEach((pool, originalTier) => {
      for (const word of pool.split(" ")) {
        if (!word) continue;
        const rank = bank.size;
        if (rank === firstRank + counts[group]) {
          firstRank = rank;
          group++;
        }
        const tier =
          slot < previousRounds
            ? originalTier
            : file.cutoffs[slot].filter((end) => rank >= end).length;
        bank.set(word, {
          tier,
          cash: cashAtRank(firstRank, rarestRank),
          ...rarityGroup(size, firstRank, counts[group]),
        });
      }
    });
    return bank;
  });
}
export function banksForRun(
  file: BankFile,
  pack: number,
  vaults: Vault[],
  previousRounds = 0,
) {
  const modern = readBanks(file);
  const legacy = previousRounds ? readBanks(file, previousRounds) : modern;
  const empty: Bank = new Map();
  return vaults.map((vault, i) => {
    if (vault.rule === "category") return empty;
    const patterns = i < previousRounds ? legacy : modern;
    return patterns[letterHeists[pack].indexOf(vault)];
  });
}
export function appraise(
  input: string,
  vault: Vault,
  bank: Bank,
  previous: (Answer | null)[],
): Answer | string {
  if (vault.rule === "category") {
    const result = categoryAnswer(vault.topic, input, vault.filter);
    if (!result)
      return input.trim()
        ? "That answer isn’t in this vault’s list. Try another name."
        : "Enter a name that fits the category.";
    if (previous.some((a) => a && answerKey(a.word) === answerKey(result.word)))
      return "You already banked that answer. Try a different one.";
    return result;
  }
  const word = input.trim().toLowerCase();
  if (!/^[a-z]{3,}$/.test(word))
    return "Enter one English word with at least three letters.";
  if (!matches(word, vault))
    return (
      "This vault needs a word " +
      ruleText[vault.rule] +
      " “" +
      vault.letters +
      "”."
    );
  const reward = bank.get(word);
  if (reward === undefined)
    return "“" + word + "” isn’t in the vault dictionary. Try another word.";
  if (previous.some((a) => a && answerKey(a.word) === word))
    return "You already banked that word. Try a different one.";
  return { word, ...reward };
}
export function edition(date: Date, game = 1) {
  const day =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  return editionForDay(day, game);
}

export function editionForDay(day: number, game = 1) {
  const offset = day - Date.UTC(2026, 11, 8) / 86400000;
  const bonus = game - 1;
  const pack =
    (((offset + bonus * 4) % heists.length) + heists.length) % heists.length;
  return {
    day,
    game,
    number:
      String(Math.max(1, offset + 12)).padStart(3, "0") +
      (bonus ? "-B" + bonus : ""),
    pack,
    vaults: bonus ? bonusRun(offset, pack, bonus) : dailyRun(offset, pack),
  };
}
