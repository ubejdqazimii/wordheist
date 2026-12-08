import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  appraise,
  banksForRun,
  edition,
  readBanks,
  tiers,
  type Answer,
} from "../src/game.ts";
import {
  heists,
  categoryPrompt,
  letterHeists,
  matches,
  topics,
  type Topic,
  type Vault,
} from "../src/puzzles.ts";
import {
  categoryAnswer,
  categoryCatalog,
  answerKey,
  catalogs,
} from "../src/categories.ts";
const data = (name: string) =>
  JSON.parse(
    readFileSync(
      new URL("../src/data/" + name + ".json", import.meta.url),
      "utf8",
    ),
  );

const used = new Set<Topic>();
assert(heists.length >= 14);
for (const [i, run] of heists.entries()) {
  const file = data("vaults/" + i);
  const banks = readBanks(file);
  assert.equal(run.length, 7);
  assert.equal(
    new Set(
      run.map((v) => (v.rule === "category" ? v.topic : v.rule + v.letters)),
    ).size,
    7,
  );
  const roundBanks = banksForRun(data("vaults/" + i), i, run);
  const answers: Answer[] = [];
  assert.equal(run.filter((p) => p.rule === "category").length, 5);
  for (const [v, letter] of letterHeists[i].entries()) {
    const bank = banks[v];
    assert(bank.has(letter.clueAnswer));
    const rewards = [...bank.values()];
    assert.equal(new Set(rewards.map((r) => r.tier)).size, 4);
    assert.equal(rewards[0].cash, 1);
    assert.equal(rewards.at(-1)!.cash, 1000);
    assert(new Set(rewards.map((r) => r.cash)).size > 10);
    let index = 0;
    let previousCash = 0;
    for (const count of file.frequencyCounts[v]) {
      const cash = rewards[index].cash;
      assert(Number.isInteger(cash) && cash >= previousCash && cash <= 1000);
      const group = rewards.slice(index, index + count);
      assert(
        group.every(
          (r) =>
            r.cash === cash &&
            r.tied === count > 1 &&
            r.rarityRank === bank.size - index - count + 1,
        ),
      );
      previousCash = cash;
      index += count;
    }
    assert.equal(index, bank.size);
    assert([...bank.keys()].every((word) => matches(word, letter)));
  }
  for (const [v, prompt] of run.entries()) {
    const answer = appraise(
      prompt.clueAnswer.toUpperCase(),
      prompt,
      roundBanks[v],
      answers,
    );
    assert(
      typeof answer !== "string",
      "Day " + i + " clue " + prompt.clueAnswer,
    );
    answers.push(answer);
    if (prompt.rule === "category") used.add(prompt.topic);
  }
  assert.equal(edition(new Date(2026, 11, 8 + i)).pack, i);
}
assert.equal(used.size, Object.keys(topics).length);
for (const topic of used) {
  const catalog = catalogs[topic];
  assert.equal(catalog.tiers.length, tiers.length);
  const amounts: number[] = [];
  const size = catalog.tiers.flat().length;
  catalog.tiers.forEach((entries: string[], tier: number) => {
    assert(entries.length > 0, topic + " needs every payout tier");
    for (const entry of entries) {
      const [name] = entry.split("|");
      const answer = categoryAnswer(topic, name)!;
      assert.equal(answer.word, name);
      assert.equal(answer.tier, tier);
      assert(Number.isInteger(answer.cash));
      const measured = amounts.length < catalog.measuredCount;
      assert.equal(answer.rarityRank, measured ? size - amounts.length : 1);
      assert.equal(answer.tied, !measured && size - catalog.measuredCount > 1);
      amounts.push(answer.cash);
      for (const alias of entry.split("|"))
        assert.deepEqual(categoryAnswer(topic, alias), answer, alias);
    }
  });
  assert.equal(amounts[0], 1);
  assert.equal(amounts.at(-1), 1000);
  assert.deepEqual(
    amounts,
    [...amounts].sort((a, b) => a - b),
  );
  assert(amounts.slice(catalog.measuredCount).every((cash) => cash === 1000));
  assert(new Set(amounts).size > 4);
}
const empty = new Map();
const animal = heists[0][0],
  country = {
    rule: "category",
    topic: "country",
    clue: "",
    clueAnswer: "",
  } as const;
for (const [topic, common, rare] of [
  ["animal", "dog", "pangolin"],
  ["country", "France", "Tuvalu"],
  ["instrument", "piano", "theorbo"],
  ["fruit", "apple", "rambutan"],
] as const)
  assert(
    categoryAnswer(topic, common)!.cash < categoryAnswer(topic, rare)!.cash,
  );
assert.deepEqual(
  categoryAnswer("country", "  U.S.A.  "),
  categoryAnswer("country", "United States"),
);
assert.equal(
  categoryAnswer("country", "sao   tome AND principe")?.word,
  "São Tomé and Príncipe",
);
assert.equal(categoryAnswer("country", "cote d'ivoire")?.word, "Ivory Coast");
assert.equal(categoryAnswer("animal", "red pandas")?.word, "red panda");
assert.equal(categoryAnswer("animal", "OX")?.word, "ox");
assert.equal(categoryAnswer("bird", "pangolin"), undefined);
assert.equal(categoryAnswer("africanCountry", "Peru"), undefined);
assert.equal(typeof appraise("Paris", country, empty, []), "string");
assert.equal(typeof appraise("France", animal, empty, []), "string");
assert.equal(
  typeof appraise("USA", country, empty, [categoryAnswer("country", "U.S.")!]),
  "string",
);
const pattern = letterHeists[0][0],
  bank = readBanks(data("vaults/0"))[0];
assert(bank.get("thatch")!.cash > bank.get("catch")!.cash);
for (const guess of ["", "no", "two words", "wrong", "zzzzatch"])
  assert.equal(typeof appraise(guess, pattern, bank, []), "string");
assert.equal(answerKey("Guinea‑Bissau"), "guinea bissau");
assert.equal(catalogs.landlockedCountry.tiers.flat().length, 45);
for (const val of [
  "Czech Republic",
  "Kazakhstan",
  "Azerbaijan",
  "Holy See",
  "Kosovo",
  "Laos",
])
  assert(categoryAnswer("landlockedCountry", val), val);
for (const val of ["France", "Iran", "Bosnia and Herzegovina", "Japan", "DRC"])
  assert.equal(categoryAnswer("landlockedCountry", val), undefined, val);
assert.deepEqual(
  categoryAnswer("landlockedCountry", "Swaziland"),
  categoryAnswer("landlockedCountry", "Eswatini"),
);
assert.equal(categoryAnswer("animalB", "dog"), undefined);
assert.equal(categoryAnswer("animalB", "rabbit"), undefined);
assert.equal(categoryAnswer("animalB", "bunnies")?.word, "bunny");
assert.equal(categoryAnswer("twoWordSport", "football"), undefined);
assert.equal(
  categoryAnswer("twoWordSport", "association football")?.word,
  "association football",
);
for (const [topic, parent, name] of [
  ["animalB", "animal", "bloodhound"],
  ["landlockedCountry", "country", "Nepal"],
] as const) {
  assert.notEqual(
    categoryAnswer(topic, name)!.cash,
    categoryAnswer(parent, name)!.cash,
  );
}
assert(
  categoryAnswer("animalB", "bear")!.tier <
    categoryAnswer("animalB", "binturong")!.tier,
);
assert(
  categoryAnswer("landlockedCountry", "Switzerland")!.tier <
    categoryAnswer("landlockedCountry", "Eswatini")!.tier,
);
for (const [topic, answer] of [
  ["animalB", "bloodhounds"],
  ["birdS", "scarlet macaw"],
  ["fruitP", "pineberry"],
  ["winterSport", "Nordic combined"],
  ["twoWordSport", "beach handball"],
  ["instrumentB", "bass flute"],
  ["stringInstrument", "charango"],
  ["landlockedCountry", "Magyarország"],
  ["citrusFruit", "finger lime"],
] as const)
  assert(categoryAnswer(topic, answer), topic + " should accept " + answer);
assert.equal(categoryAnswer("stringInstrument", "bass flute"), undefined);
assert.equal(categoryAnswer("animalB", "scarlet macaw"), undefined);
const firstPack = data("vaults/0");
assert.equal(readBanks(firstPack, 3)[0].get("thatch")!.tier, 2);
assert.equal(readBanks(firstPack)[0].get("thatch")!.tier, 1);

const promptKey = (v: Vault) =>
  v.rule === "category" ? categoryPrompt(v) : v.rule + v.letters;
const editions = new Set<string>();
let yesterday = new Set<string>();
const checked = new Set<string>();
for (let offset = 0; offset < 3653; offset++) {
  const morning = edition(new Date(2026, 11, 8 + offset, 0, 1));
  const evening = edition(new Date(2026, 11, 8 + offset, 23, 59));
  assert.deepEqual(morning.vaults, evening.vaults);
  const prompts = morning.vaults.map(promptKey);
  const bonuses = [2, 3].map((game) =>
    edition(new Date(2026, 11, 8 + offset), game),
  );
  const bonusPrompts = bonuses.flatMap((issue) => issue.vaults.map(promptKey));
  assert.equal(new Set([...prompts, ...bonusPrompts]).size, 21);
  const tomorrow = edition(new Date(2026, 11, 9 + offset));
  assert(tomorrow.vaults.every((v) => !bonusPrompts.includes(promptKey(v))));
  for (const issue of bonuses)
    assert.equal(new Set(issue.vaults.map((v) => v.clueAnswer)).size, 7);
  assert.equal(new Set(prompts).size, 7);
  assert(
    prompts.every((prompt) => !yesterday.has(prompt)),
    "Consecutive repeat on day " + offset,
  );
  yesterday = new Set(prompts);
  const set = prompts.sort().join("|");
  assert(!editions.has(set), "Repeated set on day " + offset);
  editions.add(set);
  assert.equal(new Set(morning.vaults.map((v) => v.clueAnswer)).size, 7);
  for (const v of [
    ...morning.vaults,
    ...bonuses.flatMap((issue) => issue.vaults),
  ]) {
    if (v.rule !== "category" || checked.has(categoryPrompt(v))) continue;
    const catalog = categoryCatalog(v.topic, v.filter);
    assert(catalog.tiers.every((entries) => entries.length > 0));
    assert(categoryAnswer(v.topic, v.clueAnswer, v.filter), v.clueAnswer);
    checked.add(categoryPrompt(v));
  }
}
assert.equal(
  categoryAnswer("animal", "ferrets", { rule: "ends", letters: "T" }),
  undefined,
);
console.log(
  "Verified ten years of daily editions, 21 distinct first-day questions, no repeats the next day, and valid category clues.",
);
console.log(
  "Verified 14 seven-vault daily runs, 16 categories, every clue and alias, prompt-relative payouts and legacy word banks.",
);
