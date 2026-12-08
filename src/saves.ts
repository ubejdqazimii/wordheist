import legacyPayouts from "./data/categories/legacy-payouts.json" with { type: "json" };
import { appraise, tiers, type Answer, type Bank } from "./game.ts";
import type { Vault } from "./puzzles.ts";
export type RecordPage = {
  answers: (Answer | null)[];
  deadline: number | null;
  clues: number[];
  draft: string;
  receipt: boolean;
};
const previousTiers: Record<string, Record<string, number>> = legacyPayouts;
export const ROUND_MS = 30_000;
const oldKey = (day: number) => "word-heist:vaults:v1:" + day;
function runKey(version: number, day: number, game: number) {
  return (
    "word-heist:vaults:v" +
    version +
    ":" +
    day +
    (game === 1 ? "" : ":bonus" + (game - 1))
  );
}
export const saveKey = (day: number, game = 1) => runKey(6, day, game);
function timedRun(day: number, game: number) {
  return (
    localStorage.getItem(saveKey(day, game)) ??
    localStorage.getItem(runKey(5, day, game))
  );
}

// A daily save is first written when Start heist is pressed. Older save
// versions count as play history too, so returning players keep their daily limit.
export function firstPlayDay(today: number) {
  let earliest = today;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const match = /^word-heist:(?:vaults:)?v\d+:(\d+)$/.exec(
        localStorage.key(i) ?? "",
      );
      if (match) earliest = Math.min(earliest, Number(match[1]));
    }
  } catch {
    /* Session play still works when storage is unavailable. */
  }
  return earliest;
}

export function currentHeist(day: number) {
  try {
    for (const game of [3, 2]) if (timedRun(day, game) !== null) return game;
  } catch {
    /* A fresh session starts with the daily edition. */
  }
  return 1;
}

function legacyRun(day: number) {
  return (
    localStorage.getItem("word-heist:vaults:v3:" + day) ??
    localStorage.getItem("word-heist:vaults:v2:" + day) ??
    localStorage.getItem(oldKey(day))
  );
}
function savedRun(day: number, game = 1) {
  if (game > 1) return JSON.parse(timedRun(day, game) ?? "null");
  return JSON.parse(
    timedRun(day, game) ??
      localStorage.getItem("word-heist:vaults:v4:" + day) ??
      legacyRun(day) ??
      "null",
  );
}
export type HeistId = { day: number; game: number };

export function previousHeists(current: HeistId) {
  const heists = new Map<string, HeistId>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const match = /^word-heist:vaults:v[1-6]:(\d+)(?::bonus([12]))?$/.exec(
        localStorage.key(i) ?? "",
      );
      if (!match) continue;
      const day = Number(match[1]);
      const game = 1 + Number(match[2] ?? 0);
      if (day > current.day || (day === current.day && game >= current.game))
        continue;
      heists.set(saveKey(day, game), { day, game });
    }
  } catch {
    /* History is available when browser storage can be read. */
  }
  return [...heists.values()]
    .filter(({ day, game }) => {
      try {
        const words = savedRun(day, game)?.words;
        return Array.isArray(words) && words.length > 0;
      } catch {
        return false;
      }
    })
    .sort((a, b) => b.day - a.day || b.game - a.game);
}
// Keep banked rounds and a started draft or clue valid across the format change.
export type SaveFormat = {
  legacySchedule: boolean;
  originalRounds: number;
  previousRounds: number;
};
export function savedFormat(day: number, game = 1): SaveFormat {
  const fresh = { legacySchedule: false, originalRounds: 0, previousRounds: 0 };
  try {
    const save = savedRun(day, game);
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
      legacySchedule: save.legacySchedule ?? true,
      originalRounds: count(save.originalRounds),
      previousRounds: count(save.previousRounds),
    };
  } catch {
    return fresh;
  }
}
function blankPage(): RecordPage {
  return { answers: [], deadline: null, clues: [], draft: "", receipt: false };
}

export function openBonus(day: number, game: number, roundCount: number) {
  if (timedRun(day, game) === null) {
    persist(day, blankPage(), savedFormat(day, game), roundCount, game);
  }
}

export function readPage(
  day: number,
  vaults: Vault[],
  banks: Bank[],
  game = 1,
): RecordPage {
  const page = blankPage();
  try {
    const saved = savedRun(day, game);
    if (!saved) return page;
    for (const word of Array.isArray(saved.words)
      ? saved.words.slice(0, vaults.length)
      : []) {
      const i = page.answers.length;
      if (word === null && saved.legacySchedule !== undefined) {
        page.answers.push(null);
        continue;
      }
      if (typeof word !== "string") break;
      const result = appraise(word, vaults[i], banks[i], page.answers);
      if (typeof result === "string") break;
      const vault = vaults[i];
      const bankedTier = saved.roundCount
        ? saved.tiers?.[i]
        : vault.rule === "category"
          ? previousTiers[vault.topic]?.[word]
          : undefined;
      const tier =
        Number.isInteger(bankedTier) &&
        bankedTier >= 0 &&
        bankedTier < tiers.length
          ? bankedTier
          : result.tier;
      const amount = saved.cash?.[i];
      const cash = Array.isArray(saved.cash)
        ? Number.isInteger(amount) && amount >= 1 && amount <= 1000
          ? amount
          : result.cash
        : tiers[tier].legacyCash;
      page.answers.push({ ...result, tier, cash });
    }
    if (
      !saved.receipt &&
      page.answers.length < vaults.length &&
      Number.isSafeInteger(saved.deadline) &&
      saved.deadline > 0
    )
      page.deadline = saved.deadline;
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
  game = 1,
) {
  localStorage.setItem(
    saveKey(day, game),
    JSON.stringify({
      ...format,
      roundCount,
      deadline: page.deadline,
      cash: page.answers.map((answer) => answer?.cash ?? null),
      tiers: page.answers.map((answer) => answer?.tier ?? null),
      words: page.answers.map((a) => a?.word ?? null),
      clues: page.clues,
      draft: page.draft,
      receipt: page.receipt,
    }),
  );
}
function wonHeist(day: number, game: number) {
  const run = savedRun(day, game);
  return (
    run?.words?.length === (run?.roundCount ?? 3) &&
    run.words.every((word: unknown) => typeof word === "string")
  );
}
export function streak(day: number, complete: boolean) {
  let count = Number(complete);
  try {
    if (!complete && [1, 2, 3].some((game) => wonHeist(day, game))) count = 1;
    for (let d = day - 1; ; d--) {
      const classic = JSON.parse(
        localStorage.getItem("word-heist:v1:" + d) || "null",
      );
      if ([1, 2, 3].some((game) => wonHeist(d, game))) {
        count++;
        continue;
      }
      // A player who finished the old edition already earned credit for that date.
      const v4 = JSON.parse(
        localStorage.getItem("word-heist:vaults:v4:" + d) ?? "null",
      );
      if (v4?.words?.length === 7) {
        count++;
        continue;
      }
      const earlier = JSON.parse(legacyRun(d) ?? "null");
      if (
        earlier?.words?.length !== (earlier?.roundCount ?? 3) &&
        classic?.steals?.length !== 2
      )
        break;
      count++;
    }
  } catch {
    /* Current-session play also works without storage. */
  }
  return count;
}
