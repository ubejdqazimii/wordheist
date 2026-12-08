import pluralize from "pluralize";
import animal from "./data/categories/animal.json" with { type: "json" };
import country from "./data/categories/country.json" with { type: "json" };
import fruit from "./data/categories/fruit.json" with { type: "json" };
import instrument from "./data/categories/instrument.json" with { type: "json" };
import sport from "./data/categories/sport.json" with { type: "json" };
import specialties from "./data/categories/specialties.json" with { type: "json" };
import type { Topic } from "./puzzles.ts";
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
  parent: { tiers: string[][] },
  eligible: (name: string, canonical: string) => boolean,
) {
  const entries = parent.tiers
    .flat()
    .map((entry) => {
      const names = entry.split("|");
      return names.filter((name) => eligible(name, names[0])).join("|");
    })
    .filter(Boolean);
  const tiers: string[][] = [[], [], [], []];
  entries.forEach((entry, index) =>
    tiers[Math.floor((4 * index) / entries.length)].push(entry),
  );
  return { tiers };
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
const banks = new Map<Topic, Map<string, Answer>>();
for (const topic of Object.keys(catalogs) as Topic[]) {
  const bank = new Map<string, Answer>();
  catalogs[topic].tiers.forEach((entries, tier) => {
    for (const entry of entries) {
      const names = entry.split("|");
      const answer = { word: names[0], tier };
      for (const name of names) bank.set(answerKey(name), answer);
    }
  });
  banks.set(topic, bank);
}
export function categoryAnswer(topic: Topic, input: string) {
  const key = answerKey(input).replace(/^(?:a|an|the) /, "");
  const bank = banks.get(topic)!;
  return (
    bank.get(key) ??
    (topic === "country" ||
    topic === "africanCountry" ||
    topic === "landlockedCountry"
      ? undefined
      : bank.get(pluralize.singular(key)))
  );
}
