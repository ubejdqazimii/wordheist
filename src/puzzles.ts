export type Rule = "suffix" | "contains" | "prefix";
export type LetterVault = {
  rule: Rule;
  letters: string;
  clue: string;
  clueAnswer: string;
};
type Entry = [string, string, string];
function run(end: Entry, middle: Entry, start: Entry): LetterVault[] {
  return (
    [
      ["suffix", end],
      ["contains", middle],
      ["prefix", start],
    ] as const
  ).map(([rule, [letters, clueAnswer, clue]]) => ({
    rule,
    letters,
    clueAnswer,
    clue,
  }));
}
export const letterHeists = [
  run(
    ["atch", "watch", "A little clock worn on your wrist."],
    ["oo", "spoon", "You might stir soup with one."],
    ["qu", "queen", "The most mobile piece on a chessboard."],
  ),
  run(
    ["ight", "light", "What a lamp gives off."],
    ["ll", "bell", "Pull a rope to ring one."],
    ["br", "broom", "A witch’s favorite ride."],
  ),
  run(
    ["ound", "hound", "A dog that follows a scent."],
    ["ea", "peach", "A fuzzy fruit with a stone inside."],
    ["gl", "glow", "What fireflies do at dusk."],
  ),
  run(
    ["ake", "lake", "A body of water surrounded by land."],
    ["tt", "kitten", "A very young cat."],
    ["sh", "shell", "A snail carries one on its back."],
  ),
  run(
    ["oon", "moon", "Earth’s natural satellite."],
    ["ai", "train", "It travels along railway tracks."],
    ["cl", "clock", "Its hands point to the hour."],
  ),
  run(
    ["eam", "steam", "What rises from a boiling kettle."],
    ["mb", "amber", "Fossilized tree resin."],
    ["dr", "drum", "A percussion instrument played with sticks."],
  ),
  run(
    ["ash", "flash", "A brief burst of light."],
    ["ee", "sheep", "A source of wool."],
    ["pl", "plume", "A long, ornamental feather."],
  ),
  run(
    ["ore", "shore", "Where the water meets the land."],
    ["ou", "cloud", "A white or gray shape in the sky."],
    ["cr", "crown", "A monarch wears one."],
  ),
  run(
    ["ock", "clock", "It strikes twelve at noon."],
    ["ph", "graph", "A plot of data on axes."],
    ["sk", "skate", "Glide across ice on a blade."],
  ),
  run(
    ["ell", "shell", "The hard covering of a clam."],
    ["ie", "field", "A farmer might plow one."],
    ["gr", "grape", "A fruit used for making wine."],
  ),
  run(
    ["ine", "vine", "A plant that climbs or trails."],
    ["ff", "coffee", "A brew made from roasted beans."],
    ["sp", "spoon", "A utensil with a little bowl."],
  ),
  run(
    ["ear", "pear", "A fruit with a narrow neck."],
    ["oa", "boat", "Row it across a lake."],
    ["fr", "frost", "A thin icy coating on a cold morning."],
  ),
  run(
    ["est", "nest", "A bird builds one to hold its eggs."],
    ["kn", "knuckle", "A joint visible when you make a fist."],
    ["st", "storm", "Thunder and lightning often accompany one."],
  ),
  run(
    ["ill", "drill", "A tool used to bore holes."],
    ["ir", "birch", "A tree known for its peeling bark."],
    ["bl", "bloom", "What a flower does when it opens."],
  ),
];
export function matches(word: string, vault: LetterVault) {
  if (vault.rule === "prefix") return word.startsWith(vault.letters);
  if (vault.rule === "suffix") return word.endsWith(vault.letters);
  return word.includes(vault.letters);
}
export const ruleText = {
  suffix: "ending in",
  contains: "containing",
  prefix: "starting with",
};

export const topics = {
  animalB: {
    prompt: "Name an animal that starts with B.",
    tip: "Common names and species names both count.",
  },
  landlockedCountry: {
    prompt: "Name a landlocked country.",
    tip: "Look inland. Its shores can’t open onto the ocean.",
  },
  fruitP: {
    prompt: "Name a fruit that starts with P.",
    tip: "Botanical fruits count, too.",
  },
  instrumentB: {
    prompt: "Name an instrument that starts with B.",
    tip: "An instrument from any family counts.",
  },
  birdS: {
    prompt: "Name a bird that starts with S.",
    tip: "The bird’s English name must begin with S.",
  },
  twoWordSport: {
    prompt: "Name a sport with a two-word name.",
    tip: "Enter both words of the sport’s name.",
  },
  bird: { prompt: "Name a bird.", tip: "Give its common English name." },
  africanCountry: {
    prompt: "Name a country in Africa.",
    tip: "Common names and abbreviations count.",
  },
  citrusFruit: {
    prompt: "Name a citrus fruit.",
    tip: "A variety or a hybrid counts, too.",
  },
  winterSport: {
    prompt: "Name a winter sport.",
    tip: "Think of sports played on ice or snow.",
  },
  stringInstrument: {
    prompt: "Name a string instrument.",
    tip: "Its strings can be bowed, plucked or struck.",
  },
  animal: {
    prompt: "Name an animal.",
    tip: "Common names and species names count.",
  },
  country: {
    prompt: "Name a country.",
    tip: "Country names and common abbreviations count.",
  },
  fruit: { prompt: "Name a fruit.", tip: "Botanical fruits count, too." },
  instrument: {
    prompt: "Name a musical instrument.",
    tip: "Any instrument family is fair game.",
  },
  sport: {
    prompt: "Name a sport.",
    tip: "Team and individual sports both count.",
  },
} as const;
export type Topic = keyof typeof topics;
export type CategoryVault = {
  rule: "category";
  topic: Topic;
  clue: string;
  clueAnswer: string;
};
export type Vault = LetterVault | CategoryVault;
const category = (
  topic: Topic,
  clueAnswer: string,
  clue: string,
): CategoryVault => ({ rule: "category", topic, clueAnswer, clue });
// Each spelling vault keeps its original index so existing heists can resume.
export const previousHeists: Vault[][] = [
  [
    category(
      "animal",
      "otter",
      "This whiskered swimmer may float on its back.",
    ),
    category("country", "Japan", "Kyoto was once its capital."),
    letterHeists[0][2],
  ],
  [
    letterHeists[1][0],
    category("fruit", "fig", "A soft fruit filled with tiny crunchy seeds."),
    category(
      "instrument",
      "cello",
      "This bowed instrument rests on an endpin between the player’s knees.",
    ),
  ],
  [
    category(
      "sport",
      "curling",
      "Teams sweep the ice in front of a sliding stone.",
    ),
    letterHeists[2][1],
    category(
      "animal",
      "okapi",
      "This forest relative of the giraffe has striped legs.",
    ),
  ],
  [
    category("country", "Brazil", "Brasília is its capital."),
    category(
      "instrument",
      "harp",
      "Its strings stretch across a triangular frame.",
    ),
    letterHeists[3][2],
  ],
  [
    letterHeists[4][0],
    category("sport", "archery", "An archer draws a bow in this sport."),
    category(
      "fruit",
      "quince",
      "This fragrant relative of the pear is often cooked into jelly.",
    ),
  ],
  [
    category(
      "stringInstrument",
      "banjo",
      "Pluck its strings over a round, drum-like body.",
    ),
    letterHeists[5][1],
    category("africanCountry", "Ghana", "Its capital is Accra."),
  ],
  [
    category(
      "fruit",
      "durian",
      "This spiky tropical fruit is famous for its strong smell.",
    ),
    category("animal", "echidna", "This spiny mammal lays eggs."),
    letterHeists[6][2],
  ],
  [
    letterHeists[7][0],
    category("country", "Bhutan", "Thimphu is its capital."),
    category("sport", "fencing", "An épée is used in this sport."),
  ],
  [
    category(
      "bird",
      "puffin",
      "This seabird has a brightly colored bill in breeding season.",
    ),
    letterHeists[8][1],
    category(
      "instrument",
      "oboe",
      "An orchestra often tunes to this double-reed instrument.",
    ),
  ],
  [
    category("sport", "badminton", "Players send a shuttlecock over a net."),
    category(
      "fruit",
      "lychee",
      "Peel its bumpy red shell to find translucent white flesh.",
    ),
    letterHeists[9][2],
  ],
  [
    letterHeists[10][0],
    category(
      "instrument",
      "theremin",
      "Play it by moving your hands near its antennas.",
    ),
    category("animal", "narwhal", "The male usually has a long spiral tusk."),
  ],
  [
    category("country", "Peru", "Machu Picchu is here."),
    letterHeists[11][1],
    category(
      "citrusFruit",
      "kumquat",
      "A small orange citrus fruit with an edible peel.",
    ),
  ],
  [
    category(
      "instrument",
      "trombone",
      "Change pitch by moving its brass slide.",
    ),
    category(
      "winterSport",
      "biathlon",
      "This winter sport combines skiing and shooting.",
    ),
    letterHeists[12][2],
  ],
  [
    letterHeists[13][0],
    category(
      "animal",
      "pangolin",
      "Its overlapping scales are made of keratin.",
    ),
    category("country", "Tuvalu", "Funafuti is its capital."),
  ],
];

// Unlisted slots keep their broad or specialty prompt in the rotation.
const newVaults: Record<number, Partial<Record<number, CategoryVault>>> = {
  0: {
    0: category("animalB", "beaver", "This rodent builds dams."),
    1: category("landlockedCountry", "Nepal", "Kathmandu is its capital."),
  },
  1: { 1: category("fruitP", "peach", "A fuzzy stone fruit.") },
  3: {
    1: category(
      "instrumentB",
      "bassoon",
      "A low-pitched double-reed woodwind.",
    ),
  },
  4: {
    1: category(
      "twoWordSport",
      "ice hockey",
      "Players chase a puck on skates.",
    ),
  },
  6: {
    1: category(
      "birdS",
      "swallow",
      "This fork-tailed bird catches insects in flight.",
    ),
  },
  9: {
    1: category(
      "fruitP",
      "persimmon",
      "An orange fruit often left to ripen until very soft.",
    ),
  },
  12: {
    0: category(
      "instrumentB",
      "banjo",
      "This plucked instrument has a round head stretched over its body.",
    ),
  },
};
// Keep the published opening three vaults, then visit the three remaining
// subject areas and one more spelling pattern. Each column follows the day.
const encores: [Topic, Topic, Topic, number][] = [
  ["fruitP", "twoWordSport", "stringInstrument", 0],
  ["animalB", "africanCountry", "winterSport", 2],
  ["landlockedCountry", "instrumentB", "fruit", 0],
  ["bird", "sport", "citrusFruit", 1],
  ["instrument", "landlockedCountry", "birdS", 2],
  ["fruitP", "animal", "winterSport", 0],
  ["twoWordSport", "instrumentB", "country", 1],
  ["stringInstrument", "bird", "citrusFruit", 1],
  ["fruit", "landlockedCountry", "sport", 2],
  ["animalB", "stringInstrument", "africanCountry", 0],
  ["twoWordSport", "country", "fruitP", 1],
  ["birdS", "winterSport", "instrument", 2],
  ["africanCountry", "citrusFruit", "animal", 0],
  ["fruit", "instrumentB", "twoWordSport", 2],
];
const openingVaults = previousHeists.map((run, day) =>
  run.map((vault, slot) => newVaults[day]?.[slot] ?? vault),
);
const examples = [...previousHeists.flat(), ...openingVaults.flat()].filter(
  (v): v is CategoryVault => v.rule === "category",
);
function example(topic: Topic, day: number) {
  const options = examples.filter((v) => v.topic === topic);
  return options[day % options.length];
}
export const heists = openingVaults.map((opening, day) => {
  const [fourth, fifth, seventh, pattern] = encores[day];
  return [
    ...opening,
    example(fourth, day),
    example(fifth, day),
    letterHeists[day][pattern],
    example(seventh, day),
  ];
});

export function runForSave(pack: number, original: number, previous: number) {
  const run = heists[pack].map((vault, i) =>
    i < original
      ? letterHeists[pack][i]
      : i < previous
        ? previousHeists[pack][i]
        : vault,
  );
  // An early all-spelling save may already have played the encore pattern.
  if (run.slice(0, 3).includes(run[5])) {
    const played = new Set(
      run.filter((v) => v.rule === "category").map((v) => v.topic),
    );
    run[5] = examples.find((v) => !played.has(v.topic))!;
  }
  return run;
}
