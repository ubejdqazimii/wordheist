import pluralize from "pluralize";
import animal from "./data/categories/animal.json" with { type: "json" };
import country from "./data/categories/country.json" with { type: "json" };
import fruit from "./data/categories/fruit.json" with { type: "json" };
import instrument from "./data/categories/instrument.json" with { type: "json" };
import sport from "./data/categories/sport.json" with { type: "json" };
import specialties from "./data/categories/specialties.json" with { type: "json" };
import type { Topic, NameFilter } from "./puzzles.ts";
import { cashAtRank, rarityGroup } from "./scoring.ts";
import type { Answer } from "./game.ts";

export function answerKey(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[.’']/g, "")
    .replace(/&/g, " and ")
    .replace(/[-‐‑–—\s]+/g, " ")
    .trim();
}
// The bundled tiers and entries are already sorted by descending name frequency.
// Filter names first, count each animal/country/etc. once, then split its prompt's ranks.
function rankedSubset(
  parent: Catalog,
  eligible: (name: string, canonical: string) => boolean,
) {
  let measuredCount = 0;
  const entries = parent.tiers
    .flat()
    .map((entry, index) => {
      const names = entry.split("|");
      const eligibleNames = names.filter((name) => eligible(name, names[0]));
      if (eligibleNames.length && index < parent.measuredCount) measuredCount++;
      return eligibleNames.join("|");
    })
    .filter(Boolean);
  const tiers: string[][] = [[], [], [], []];
  entries.forEach((entry, index) =>
    tiers[Math.floor((4 * index) / entries.length)].push(entry),
  );
  return { tiers, measuredCount };
}
// UN landlocked-state list, plus Kosovo from the game's country catalog.
// https://www.un.org/oceancapacity/sites/default/files/2023unnf_aryal.pdf
const landlocked = new Set(
  "Afghanistan|Andorra|Armenia|Austria|Azerbaijan|Belarus|Bhutan|Bolivia|Botswana|Burkina Faso|Burundi|Central African Republic|Chad|Czechia|Eswatini|Ethiopia|Hungary|Kazakhstan|Kosovo|Kyrgyzstan|Laos|Lesotho|Liechtenstein|Luxembourg|Malawi|Mali|Moldova|Mongolia|Nepal|Niger|North Macedonia|Paraguay|Rwanda|San Marino|Serbia|Slovakia|South Sudan|Switzerland|Tajikistan|Turkmenistan|Uganda|Uzbekistan|Vatican City|Zambia|Zimbabwe".split(
    "|",
  ),
);
const startsWith = (letter: string) => (name: string) =>
  answerKey(name).startsWith(letter);
export const catalogs = {
  animal,
  country,
  fruit,
  instrument,
  sport,
  ...specialties,
  animalB: rankedSubset(animal, startsWith("b")),
  landlockedCountry: rankedSubset(country, (_, canonical) =>
    landlocked.has(canonical),
  ),
  fruitP: rankedSubset(fruit, startsWith("p")),
  instrumentB: rankedSubset(instrument, startsWith("b")),
  birdS: rankedSubset(specialties.bird, startsWith("s")),
  twoWordSport: rankedSubset(
    sport,
    (name) => name.trim().split(/\s+/).length === 2,
  ),
};
type Catalog = { tiers: string[][]; measuredCount: number };
const variants = new Map<string, Catalog>();
function fitsNameFilter(name: string, filter: NameFilter) {
  const key = answerKey(name);
  const letters = filter.letters.toLowerCase();
  if (filter.rule === "starts") return key.startsWith(letters);
  if (filter.rule === "ends") return key.endsWith(letters);
  return key.includes(letters);
}
export function categoryCatalog(topic: Topic, filter?: NameFilter): Catalog {
  if (!filter) return catalogs[topic];
  const key = [topic, filter.rule, filter.letters].join("/");
  const cached = variants.get(key);
  if (cached) return cached;
  const catalog = rankedSubset(catalogs[topic], (name) =>
    fitsNameFilter(name, filter),
  );
  variants.set(key, catalog);
  return catalog;
}
const banks = new WeakMap<Catalog, Map<string, Answer>>();
function answerBank(catalog: Catalog) {
  const cached = banks.get(catalog);
  if (cached) return cached;
  const bank = new Map<string, Answer>();
  const size = catalog.tiers.reduce((sum, entries) => sum + entries.length, 0);
  const rarestRank = Math.min(catalog.measuredCount, size - 1);
  let rank = 0;
  catalog.tiers.forEach((entries, tier) => {
    for (const entry of entries) {
      const names = entry.split("|");
      const cash =
        rank < catalog.measuredCount ? cashAtRank(rank, rarestRank) : 1000;
      const rarity =
        rank < catalog.measuredCount
          ? rarityGroup(size, rank, 1)
          : rarityGroup(
              size,
              catalog.measuredCount,
              size - catalog.measuredCount,
            );
      const answer = { word: names[0], tier, cash, ...rarity };
      rank++;
      for (const name of names) bank.set(answerKey(name), answer);
    }
  });
  banks.set(catalog, bank);
  return bank;
}
export function categoryAnswer(
  topic: Topic,
  input: string,
  filter?: NameFilter,
) {
  const key = answerKey(input).replace(/^(?:a|an|the) /, "");
  if (filter && !fitsNameFilter(key, filter)) return undefined;
  const bank = answerBank(categoryCatalog(topic, filter));
  return (
    bank.get(key) ??
    (topic === "country" ||
    topic === "africanCountry" ||
    topic === "landlockedCountry"
      ? undefined
      : bank.get(pluralize.singular(key)))
  );
}
