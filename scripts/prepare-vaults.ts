import { decode } from "@msgpack/msgpack";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { letterHeists, matches } from "../src/puzzles.ts";
// Input: wordfreq/wordfreq/data/large_en.msgpack.gz from github.com/rspeer/wordfreq.
const [header, ...bins] = decode(gunzipSync(readFileSync(process.argv[2]))) as [
  { format: string; version: number },
  ...string[][],
];
if (header.format !== "cB" || header.version !== 1)
  throw new Error("Unrecognized wordfreq input");
const frequencies = new Map<string, number>();
bins.forEach((words, index) => {
  for (const word of words) frequencies.set(word, index);
});
const dictionary: string[] = JSON.parse(
  readFileSync("node_modules/an-array-of-english-words/index.json", "utf8"),
);
const credits = {
  source:
    "English word frequency data from wordfreq by Robyn Speer, https://github.com/rspeer/wordfreq",
  adaptation:
    "Words ranked within each letter prompt. Unmeasured words share the rarest payout. Original frequency bands are retained for old saves.",
  license:
    "Frequency tier data is distributed under CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/",
  attribution: readFileSync("public/wordfreq-notice.txt", "utf8"),
  dictionary: readFileSync("public/word-list-license.txt", "utf8"),
};
mkdirSync("src/data/vaults", { recursive: true });
letterHeists.forEach((vaults, index) => {
  const cutoffs: number[][] = [];
  const frequencyCounts: number[][] = [];
  const rank = (word: string) => frequencies.get(word) ?? Infinity;
  const pools = vaults.map((vault) => {
    const eligible = dictionary
      .filter((w) => /^[a-z]{3,}$/.test(w) && matches(w, vault))
      .sort((a, b) => rank(a) - rank(b));
    const groups: number[] = [];
    let previousFrequency: number | undefined;
    for (const word of eligible) {
      const frequency = rank(word);
      if (frequency !== previousFrequency) groups.push(0);
      groups[groups.length - 1]++;
      previousFrequency = frequency;
    }
    frequencyCounts.push(groups);
    const measured = eligible.filter((w) => frequencies.has(w));
    // Rank measured words in this prompt. Keep words with equal frequencies together.
    const ends = [0.25, 0.5, 0.75].map((fraction) => {
      const boundary = rank(
        measured[Math.ceil(measured.length * fraction) - 1],
      );
      return measured.filter((w) => rank(w) <= boundary).length;
    });
    cutoffs.push(ends);
    const original: string[][] = [[], [], [], []];
    for (const word of eligible) {
      const bin = rank(word);
      original[bin <= 450 ? 0 : bin <= 550 ? 1 : bin <= 650 ? 2 : 3].push(word);
    }
    return original.map((words) => words.join(" "));
  });
  writeFileSync(
    "src/data/vaults/" + index + ".json",
    JSON.stringify({ credits, vaults: pools, cutoffs, frequencyCounts }) + "\n",
  );
});
console.log("Prepared " + letterHeists.length + " letter-vault packs.");
