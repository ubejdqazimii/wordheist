import { useEffect, useRef, useState, useMemo, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  Coins,
  Crosshair,
  Diamond,
  Fingerprint,
  PawPrint,
  Globe2,
  Cherry,
  Music2,
  Trophy,
  Bird,
  Snowflake,
  Citrus,
  Flame,
  KeyRound,
  Lightbulb,
  LockKeyhole,
  Newspaper,
  Share2,
  UnlockKeyhole,
  X,
} from "lucide-react";
import {
  appraise,
  edition,
  money,
  banksForRun,
  tiers,
  type Bank,
  type BankFile,
} from "./game";
import { ruleText, topics, runForSave, type Vault } from "./puzzles";
import {
  savedFormat,
  type SaveFormat,
  persist,
  readPage,
  saveKey,
  streak,
  type RecordPage,
} from "./saves";
import { catalogs } from "./categories";
import "./style.css";

const categoryIcons = {
  animalB: PawPrint,
  landlockedCountry: Globe2,
  fruitP: Cherry,
  instrumentB: Music2,
  birdS: Bird,
  twoWordSport: Trophy,
  bird: Bird,
  africanCountry: Globe2,
  citrusFruit: Citrus,
  winterSport: Snowflake,
  stringInstrument: Music2,
  animal: PawPrint,
  country: Globe2,
  fruit: Cherry,
  instrument: Music2,
  sport: Trophy,
};
const files = import.meta.glob<{ default: BankFile }>("./data/vaults/*.json");
function App() {
  const [date, setDate] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setDate(new Date());
    const timer = setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const issue = edition(date);
  return <Edition key={issue.day} date={date} issue={issue} />;
}
function Edition({
  date,
  issue,
}: {
  date: Date;
  issue: ReturnType<typeof edition>;
}) {
  const [format] = useState(() => savedFormat(issue.day));
  const vaults = useMemo(
    () => runForSave(issue.pack, format.originalRounds, format.previousRounds),
    [issue.pack, format],
  );
  const [banks, setBanks] = useState<Bank[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const help = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let active = true;
    setFailed(false);
    files["./data/vaults/" + issue.pack + ".json"]()
      .then((file) => {
        if (!active) return;
        setBanks(
          banksForRun(file.default, issue.pack, vaults, format.previousRounds),
        );
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [issue.pack, attempt, format, vaults]);
  return (
    <div className="sheet">
      <nav className="topline">
        <span className="publisher">
          <Newspaper size={20} /> The Puzzle Press
        </span>
        <button className="help" onClick={() => help.current?.showModal()}>
          <CircleHelp size={15} /> How to play
        </button>
      </nav>
      <header className="masthead">
        <div>
          <div className="edition mono">
            <span className="redline" /> DAILY WORD GAME
          </div>
          <h1>
            Word Heist<span>.</span>
          </h1>
          <p>Seven vaults. Rarer answers. A bigger haul.</p>
        </div>
        <img
          className="burglar"
          src={import.meta.env.BASE_URL + "burglar.png"}
          alt=""
        />
      </header>
      <div className="dateline mono">
        <span>
          {date.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </span>
        <span>
          DAILY EDITION <b>№ {issue.number}</b>
        </span>
      </div>
      {banks ? (
        <Game issue={issue} banks={banks} format={format} vaults={vaults} />
      ) : (
        <main className="loading" role="status">
          {failed ? (
            <>
              <p>Today’s vault couldn’t load.</p>
              <button onClick={() => setAttempt(attempt + 1)}>Try again</button>
            </>
          ) : (
            "Opening today’s vaults…"
          )}
        </main>
      )}
      <footer>
        <span>
          <Crosshair size={14} /> Word Heist
        </span>
        <span className="mono">A NEW HEIST EVERY DAY</span>
      </footer>
      <dialog
        ref={help}
        aria-labelledby="rules-title"
        onClick={(e) => {
          if (e.target === help.current) help.current?.close();
        }}
      >
        <div className="modal-head">
          <h2 id="rules-title">How to play</h2>
          <button
            aria-label="Close instructions"
            onClick={() => help.current?.close()}
          >
            <X size={21} />
          </button>
        </div>
        <ol>
          <li>
            Name something in the category or find a word that fits the letter
            pattern. Category answers can be several words. Letter puzzles need
            at least three letters.
          </li>
          <li>
            Press <b>Crack vault</b> to bank it. Your first valid answer locks
            in. An invalid guess gets another try.
          </li>
          <li>
            Open all seven vaults to finish the daily heist. Use a different
            answer for each vault.
          </li>
        </ol>
        <h3>How rarity pays</h3>
        <p>
          Each vault ranks only its eligible answers. Common finds pay $100,
          uncommon finds $250, rare finds $500 and exceptional finds $1,000.
          Category ranks use English book frequencies for each entry’s usual
          name. Letter vaults rank measured words from wordfreq, with unmeasured
          words in the top payout tier. Alternate names share one rank and must
          also fit the prompt.
        </p>
        <p>
          A clue points to one possible answer. Finish without clues for a{" "}
          <b>Clean Getaway</b>.
        </p>
        <a
          className="credit"
          href={import.meta.env.BASE_URL + "wordfreq-notice.txt"}
          target="_blank"
          rel="noreferrer"
        >
          Letter frequency credits
        </a>
        <a
          className="credit category-credit"
          href="https://books.google.com/ngrams/info"
          target="_blank"
          rel="noreferrer"
        >
          Category frequency data
        </a>
        <button className="steal" onClick={() => help.current?.close()}>
          Got it <Check size={16} />
        </button>
      </dialog>
    </div>
  );
}
function Prompt({ vault }: { vault: Vault }) {
  if (vault.rule === "category") {
    const Icon = categoryIcons[vault.topic];
    const { prompt, tip } = topics[vault.topic];
    return (
      <div className="category-prompt">
        <div className="category-seal" aria-hidden="true">
          <Icon size={32} strokeWidth={1.6} />
        </div>
        <h2 id="prompt">{prompt}</h2>
        <p>{tip}</p>
      </div>
    );
  }
  return (
    <>
      <h2 id="prompt">
        Name a word {ruleText[vault.rule]}{" "}
        <span className="sr-only">{vault.letters}</span>
      </h2>
      <div className="combination" aria-hidden="true">
        <i className="rivet" />
        {vault.letters
          .toUpperCase()
          .split("")
          .map((letter, i) => (
            <span className="wheel" key={i}>
              {letter}
            </span>
          ))}
        <i className="rivet" />
      </div>
    </>
  );
}
function Game({
  issue,
  banks,
  format,
  vaults,
}: {
  issue: ReturnType<typeof edition>;
  banks: Bank[];
  format: SaveFormat;
  vaults: Vault[];
}) {
  const { day, number } = issue;

  const [page, setPage] = useState(() => readPage(day, vaults, banks));
  const [notice, setNotice] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [saveError, setSaveError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const { answers, clues, receipt } = page;
  const done = answers.length === vaults.length;
  const index = Math.min(answers.length - Number(receipt), vaults.length - 1);
  const vault = vaults[index];
  const current = answers[index];
  const poolSize =
    vault.rule === "category"
      ? catalogs[vault.topic].tiers.reduce(
          (count, entries) => count + entries.length,
          0,
        )
      : banks[index].size;
  const total = answers.reduce((sum, a) => sum + tiers[a.tier].cash, 0);
  const clueUsed = clues.includes(index);
  const progress = String(index + 1).padStart(2, "0");
  function save(p: RecordPage) {
    setPage(p);
    try {
      persist(day, p, format, vaults.length);
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  }
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === null || e.key === saveKey(day)) {
        setPage(readPage(day, vaults, banks));
        setNotice("");
        setShareStatus("");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [day, vaults, banks]);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (receipt || done) return;
    const result = appraise(page.draft, vault, banks[index], answers);
    if (typeof result === "string") {
      setNotice(result);
      input.current?.focus();
      return;
    }
    save({
      ...page,
      answers: [...answers, result],
      draft: "",
      receipt: answers.length + 1 < vaults.length,
    });
    setNotice("");
    setShareStatus("");
    requestAnimationFrame(() => next.current?.focus({ preventScroll: true }));
  }
  function advance() {
    save({ ...page, receipt: false });
    setNotice("");
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }
  async function share() {
    const text =
      "Word Heist #" +
      number +
      " 🥷 " +
      answers.length +
      "/" +
      vaults.length +
      " vaults · " +
      money(total) +
      " haul · " +
      clues.length +
      " " +
      (clues.length === 1 ? "clue" : "clues");
    try {
      await navigator.clipboard.writeText(text);
      setShareStatus("Copied!");
    } catch {
      const field = document.createElement("textarea");
      field.value = text;
      document.body.append(field);
      field.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } finally {
        field.remove();
        setShareStatus(copied ? "Copied!" : text);
      }
    }
  }
  return (
    <>
      <main className="layout">
        <article className="board">
          <div className="board-head">
            <h2>
              <Fingerprint size={23} /> The Daily Vaults
            </h2>
            <span className="mono">CASE #{number}</span>
          </div>
          {receipt || done ? (
            <div className="receipt" key={"receipt" + index}>
              <div className="folio mono">
                <span />
                {done ? "CASE CLOSED" : "VAULT " + progress + " OPENED"}
                <span />
              </div>
              <div className="seal">
                {done ? <Coins size={38} /> : <UnlockKeyhole size={36} />}
              </div>
              <h2>
                {done
                  ? clues.length
                    ? "Heist complete!"
                    : "Clean Getaway!"
                  : "Vault cracked."}
              </h2>
              <p className="result-word">
                <strong>{current.word}</strong> earned{" "}
                {money(tiers[current.tier].cash)}.
              </p>
              <div className="payout-result">
                <span className="mono">
                  {done
                    ? "TOTAL HAUL"
                    : tiers[current.tier].name.toUpperCase() + " FIND"}
                </span>
                <b>
                  {done ? "" : "+"}
                  {money(done ? total : tiers[current.tier].cash)}
                </b>
              </div>
              {done ? (
                <button ref={next} className="steal" onClick={share}>
                  <Share2 size={17} /> Share result
                </button>
              ) : (
                <button ref={next} className="steal" onClick={advance}>
                  Next vault <ArrowRight size={18} />
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="challenge">
                <div className="folio mono">
                  <span /> VAULT {progress} OF{" "}
                  {String(vaults.length).padStart(2, "0")} <span />
                </div>
                <Prompt vault={vault} />
              </div>
              <form className="entry" onSubmit={submit}>
                <div className="input-label">
                  <label htmlFor="answer">
                    {vault.rule === "category" ? "Your answer" : "Your word"}
                  </label>
                  <button
                    type="button"
                    className="hint"
                    disabled={clueUsed}
                    onClick={() => {
                      save({ ...page, clues: [...clues, index] });
                      setShareStatus("");
                    }}
                  >
                    <Lightbulb size={15} />
                    {clueUsed ? "Clue used" : "Get a clue"}
                  </button>
                </div>
                {clueUsed && (
                  <p className="clue-text" role="status">
                    {vault.clue}
                  </p>
                )}
                <input
                  id="answer"
                  ref={input}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  maxLength={80}
                  placeholder="Type your answer…"
                  aria-describedby={notice ? "guess-error" : "prompt"}
                  aria-invalid={!!notice}
                  value={page.draft}
                  onChange={(e) => {
                    save({ ...page, draft: e.target.value });
                    setNotice("");
                  }}
                />
                {notice && (
                  <p id="guess-error" className="error" role="alert">
                    {notice}
                  </p>
                )}
                <div className="entry-bottom">
                  <p>Your first valid answer locks in.</p>
                  <button className="steal" type="submit">
                    Crack vault <ArrowUpRight size={17} />
                  </button>
                </div>
              </form>
            </>
          )}
        </article>
        <aside>
          <section className="record">
            <div className="record-title">
              <h2>Haul Ledger</h2>
              <Coins size={20} />
            </div>
            <div className="balance">
              <div className="mono">TOTAL HAUL</div>
              <strong>{money(total)}</strong>
            </div>
            <ol className="ledger">
              {vaults.map((_, i) => {
                const a = answers[i];
                return (
                  <li
                    key={i}
                    className={a ? "banked" : i === index ? "active" : ""}
                  >
                    <span className="ledger-icon">
                      {a ? (
                        <Check size={15} />
                      ) : i === index ? (
                        <KeyRound size={15} />
                      ) : (
                        <LockKeyhole size={14} />
                      )}
                    </span>
                    <div>
                      <span className="mono">VAULT 0{i + 1}</span>
                      {a && <b>{a.word}</b>}
                    </div>
                    <span className="ledger-amount">
                      {a
                        ? "+" + money(tiers[a.tier].cash)
                        : i === index
                          ? "In play"
                          : "Locked"}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="stats">
              <span>
                <Flame size={16} /> {streak(day, done)}-day streak
              </span>
              <button onClick={share}>
                <Share2 size={15} />{" "}
                {shareStatus === "Copied!" ? "Copied!" : "Share"}
              </button>
            </div>
            {shareStatus && (
              <span
                role="status"
                className={shareStatus === "Copied!" ? "sr-only" : "share-text"}
              >
                {shareStatus}
              </span>
            )}
          </section>
          <section className="rates">
            <div className="clue-title">
              <Diamond size={18} />
              <h2>Payout Table</h2>
            </div>
            {index >= format.previousRounds && (
              <p className="pool-size">
                Rarity is ranked within this vault’s{" "}
                {poolSize.toLocaleString("en-US")} entries.
              </p>
            )}
            <div className="rate-grid">
              {tiers.map((t) => (
                <div key={t.name}>
                  <span>{t.name}</span>
                  <b>{money(t.cash)}</b>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </main>
      {saveError && (
        <p role="alert">
          Your browser couldn’t save this heist. Allow local storage to keep
          your progress.
        </p>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
