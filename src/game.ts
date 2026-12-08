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
export const tiers = [
  { name: "Common", cash: 100 },
  { name: "Uncommon", cash: 250 },
  { name: "Rare", cash: 500 },
  { name: "Exceptional", cash: 1000 },
] as const;
export const money = (cash: number) => "$" + cash.toLocaleString("en-US");
export type Bank = Map<string, number>;
export type Answer = { word: string; tier: number };
export type BankFile = { vaults: string[][]; cutoffs: number[][] };
export function readBanks(file: BankFile, previousRounds = 0): Bank[] {
  return file.vaults.map((pools, slot) => {
    const bank: Bank = new Map();
    pools.forEach((pool, tier) => {
      for (const word of pool.split(" ")) {
        if (!word) continue;
        const rank = bank.size;
        const payout =
          slot < previousRounds
            ? tier
            : file.cutoffs[slot].filter((end) => rank >= end).length;
        bank.set(word, payout);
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
  const tier = bank.get(word);
  if (tier === undefined)
    return "“" + word + "” isn’t in the vault dictionary. Try another word.";
  if (previous.some((a) => a && answerKey(a.word) === word))
    return "You already banked that word. Try a different one.";
  return { word, tier };
}
export function edition(date: Date, game = 1) {
  const day =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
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
