import legacyPayouts from "./data/categories/legacy-payouts.json" with { type: "json" };
import { appraise, type Answer, type Bank } from "./game.ts";
import type { Vault } from "./puzzles.ts";
export type RecordPage = {
  answers: Answer[];
  clues: number[];
  draft: string;
  receipt: boolean;
};
const previousTiers: Record<string, Record<string, number>> = legacyPayouts;
const oldKey = (day: number) => "word-heist:vaults:v1:" + day;
export const saveKey = (day: number) => "word-heist:vaults:v4:" + day;
function legacyRun(day: number) {
  return (
    localStorage.getItem("word-heist:vaults:v3:" + day) ??
    localStorage.getItem("word-heist:vaults:v2:" + day) ??
    localStorage.getItem(oldKey(day))
  );
}
function savedRun(day: number) {
  return JSON.parse(
    localStorage.getItem(saveKey(day)) ?? legacyRun(day) ?? "null",
  );
}
// Keep banked rounds and a started draft or clue valid across the format change.
export type SaveFormat = { originalRounds: number; previousRounds: number };
export function savedFormat(day: number): SaveFormat {
  const fresh = { originalRounds: 0, previousRounds: 0 };
  try {
    const save = savedRun(day);
    if (!save) return fresh;
    const banked = Array.isArray(save.words) ? save.words.length : 0;
    const started =
      !save.receipt && (save.draft || save.clues?.includes(banked));
    const startedRounds = Math.min(3, banked + Number(Boolean(started)));
    const count = (n: unknown) =>
      typeof n === "number" && Number.isInteger(n)
        ? Math.max(0, Math.min(3, n))
        : startedRounds;
    return {
      originalRounds: count(save.originalRounds),
      previousRounds: count(save.previousRounds),
    };
  } catch {
    return fresh;
  }
}
export function readPage(
  day: number,
  vaults: Vault[],
  banks: Bank[],
): RecordPage {
  const page: RecordPage = {
    answers: [],
    clues: [],
    draft: "",
    receipt: false,
  };
  try {
    const saved = savedRun(day);
    if (!saved) return page;
    for (const word of Array.isArray(saved.words)
      ? saved.words.slice(0, vaults.length)
      : []) {
      const i = page.answers.length;
      if (typeof word !== "string") break;
      const result = appraise(word, vaults[i], banks[i], page.answers);
      if (typeof result === "string") break;
      const vault = vaults[i];
      const bankedTier = saved.roundCount
        ? saved.tiers?.[i]
        : vault.rule === "category"
          ? previousTiers[vault.topic]?.[word]
          : undefined;
      page.answers.push(
        Number.isInteger(bankedTier) && bankedTier >= 0 && bankedTier < 4
          ? { ...result, tier: bankedTier }
          : result,
      );
    }
    page.clues = Array.from(
      new Set<number>(
        (Array.isArray(saved.clues) ? saved.clues : []).filter(
          (i: number) =>
            Number.isInteger(i) &&
            i >= 0 &&
            i < vaults.length &&
            i <= page.answers.length,
        ),
      ),
    );
    page.receipt =
      saved.receipt === true &&
      page.answers.length > 0 &&
      page.answers.length < vaults.length;
    if (
      !page.receipt &&
      page.answers.length < vaults.length &&
      typeof saved.draft === "string"
    )
      page.draft = saved.draft.slice(0, 80);
  } catch {
    /* A damaged or unavailable save should still open the puzzle. */
  }
  return page;
}
export function persist(
  day: number,
  page: RecordPage,
  format: SaveFormat,
  roundCount: number,
) {
  localStorage.setItem(
    saveKey(day),
    JSON.stringify({
      ...format,
      roundCount,
      tiers: page.answers.map((answer) => answer.tier),
      words: page.answers.map((a) => a.word),
      clues: page.clues,
      draft: page.draft,
      receipt: page.receipt,
    }),
  );
}
export function streak(day: number, complete: boolean) {
  let count = Number(complete);
  try {
    for (let d = day - 1; ; d--) {
      const vaults = savedRun(d);
      const classic = JSON.parse(
        localStorage.getItem("word-heist:v1:" + d) || "null",
      );
      if (vaults?.words?.length === (vaults?.roundCount ?? 3)) {
        count++;
        continue;
      }
      // A player who finished the old edition already earned credit for that date.
      const earlier = JSON.parse(legacyRun(d) ?? "null");
      if (earlier?.words?.length !== 3 && classic?.steals?.length !== 2) break;
      count++;
    }
  } catch {
    /* Current-session play also works without storage. */
  }
  return count;
}
