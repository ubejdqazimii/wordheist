import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useMemo,
  type FormEvent,
} from "react";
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
  Timer,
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
  type Answer,
  type Bank,
  type BankFile,
} from "./game";
import {
  ruleText,
  topics,
  categoryPrompt,
  runForSave,
  type Vault,
} from "./puzzles";
import {
  savedFormat,
  firstPlayDay,
  currentHeist,
  openBonus,
  ROUND_MS,
  type SaveFormat,
  persist,
  readPage,
  saveKey,
  streak,
  type RecordPage,
} from "./saves";
import { rarityText } from "./scoring";
import { categoryCatalog } from "./categories";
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
    const tick = () => {
      const now = new Date();
      setDate((previous) =>
        previous.toDateString() === now.toDateString() ? previous : now,
      );
    };
    const midnight = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + 1,
    );
    const timer = setTimeout(
      tick,
      Math.max(0, midnight.getTime() - Date.now()),
    );
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [date]);
  const issue = useMemo(() => edition(date), [date]);
  return <Day key={issue.day} date={date} daily={issue} />;
}

function Day({
  date,
  daily,
}: {
  date: Date;
  daily: ReturnType<typeof edition>;
}) {
  const { day } = daily;
  const [limit] = useState(() => (firstPlayDay(day) === day ? 3 : 1));
  const [game, setGame] = useState(() => (limit === 3 ? currentHeist(day) : 1));
  const issue = useMemo(
    () => (game === 1 ? daily : edition(date, game)),
    [date, daily, game],
  );
  useEffect(() => {
    if (limit === 1) return;
    const sync = (e: StorageEvent) => {
      if (
        e.key === null ||
        e.key === saveKey(day, 2) ||
        e.key === saveKey(day, 3)
      ) {
        setGame(currentHeist(day));
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [day, limit]);

  function nextHeist() {
    if (game >= limit) return;
    try {
      openBonus(day, game + 1, issue.vaults.length);
    } catch {
      /* Keep the bonus playable in memory when storage is unavailable. */
    }
    setGame(game + 1);
  }
  return (
    <Edition
      key={game}
      date={date}
      issue={issue}
      limit={limit}
      nextHeist={nextHeist}
    />
  );
}
function Edition({
  date,
  issue,
  limit,
  nextHeist,
}: {
  date: Date;
  limit: number;
  nextHeist: () => void;
  issue: ReturnType<typeof edition>;
}) {
  const [format] = useState(() => savedFormat(issue.day, issue.game));
  const vaults = useMemo(
    () =>
      format.legacySchedule
        ? runForSave(issue.pack, format.originalRounds, format.previousRounds)
        : issue.vaults,
    [issue, format],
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
          {issue.game === 1 ? "DAILY EDITION" : "BONUS EDITION"}{" "}
          <b>№ {issue.number}</b>
        </span>
      </div>
      {banks ? (
        <Game
          issue={issue}
          banks={banks}
          format={format}
          vaults={vaults}
          limit={limit}
          nextHeist={nextHeist}
        />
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
        <p>
          Your first day has three heists. After that, one new heist opens each
          day at local midnight.
        </p>
        <ol>
          <li>
            Press <b>Start heist</b> to reveal the first question and start its
            timer. Name something in the category or find a word that fits the
            letter pattern. Category answers can be several words. Letter
            puzzles need at least three letters.
          </li>
          <li>
            Press <b>Crack vault</b> to bank it. Your first valid answer locks
            in. You have 30 seconds from the moment the question opens. You can
            retry while the clock is running.
          </li>
          <li>
            When time runs out, that vault closes for $0. Press Next vault when
            you’re ready for the next clock to start. Crack all seven to earn a
            streak day.
          </li>
        </ol>
        <h3>How rarity pays</h3>
        <p>
          Each vault ranks its eligible answers from most common ($1) to rarest
          ($1,000). Your rank sets your payout, rounded to the nearest dollar.
          Category vaults use English book frequencies and letter vaults use
          wordfreq. Tied answers and alternate names earn the same amount.
          Entries with no recorded frequency earn $1,000.
        </p>
        <p>
          A clue points to one possible answer. Crack all seven without clues
          for a <b>Clean Getaway</b>.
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
function Question({
  vault,
  lettersOnTiles = false,
}: {
  vault: Vault;
  lettersOnTiles?: boolean;
}) {
  if (vault.rule === "category") return categoryPrompt(vault);
  return (
    <>
      Name a word {ruleText[vault.rule]}{" "}
      <span className={lettersOnTiles ? "sr-only" : undefined}>
        {vault.letters.toUpperCase()}
      </span>
    </>
  );
}
function Prompt({ vault }: { vault: Vault }) {
  if (vault.rule === "category") {
    const Icon = categoryIcons[vault.topic];
    const { tip } = topics[vault.topic];
    return (
      <div className="category-prompt">
        <div className="category-seal" aria-hidden="true">
          <Icon size={32} strokeWidth={1.6} />
        </div>
        <h2 id="prompt">
          <Question vault={vault} />
        </h2>
        <p>{tip}</p>
      </div>
    );
  }
  return (
    <>
      <h2 id="prompt">
        <Question vault={vault} lettersOnTiles />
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
  limit,
  nextHeist,
}: {
  issue: ReturnType<typeof edition>;
  banks: Bank[];
  format: SaveFormat;
  vaults: Vault[];
  limit: number;
  nextHeist: () => void;
}) {
  const { day, number, game } = issue;

  const stored = useRef<string | null>(null);
  function load() {
    try {
      stored.current = localStorage.getItem(saveKey(day, game));
    } catch {
      /* Storage is optional. */
    }
    return readPage(day, vaults, banks, game);
  }
  const [page, setPage] = useState(load);
  const [seconds, setSeconds] = useState(ROUND_MS / 1000);
  const [notice, setNotice] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [saveError, setSaveError] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const { answers, clues, receipt } = page;
  const waitingToStart = answers.length === 0 && page.deadline === null;
  const done = answers.length === vaults.length;
  const index = Math.min(answers.length - Number(receipt), vaults.length - 1);
  const vault = vaults[index];
  const current = answers[index];
  const poolSizes = useMemo(
    () =>
      vaults.map((v, i) =>
        v.rule === "category"
          ? categoryCatalog(v.topic, v.filter).tiers.reduce(
              (count, entries) => count + entries.length,
              0,
            )
          : banks[i].size,
      ),
    [vaults, banks],
  );
  const poolSize = poolSizes[index];
  const cracked = answers.filter((a) => a !== null).length;
  const total = answers.reduce((sum, a) => sum + (a?.cash ?? 0), 0);
  const clueUsed = clues.includes(index);
  const progress = String(index + 1).padStart(2, "0");
  function save(p: RecordPage) {
    try {
      if (stored.current !== localStorage.getItem(saveKey(day, game))) {
        setPage(load());
        return;
      }
      persist(day, p, format, vaults.length, game);
      stored.current = localStorage.getItem(saveKey(day, game));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
    setPage(p);
  }
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === null || e.key === saveKey(day, game)) {
        setPage(load());
        setNotice("");
        setShareStatus("");
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [day, game, vaults, banks]);
  function finishRound(result: Answer | null) {
    save({
      ...page,
      answers: [...answers, result],
      deadline: null,
      draft: "",
      receipt: answers.length + 1 < vaults.length,
    });
    setNotice("");
    setShareStatus("");
    requestAnimationFrame(() => next.current?.focus({ preventScroll: true }));
  }
  function expired() {
    if (page.deadline === null || Date.now() < page.deadline) return false;
    finishRound(null);
    return true;
  }
  const tick = useEffectEvent(() => {
    if (waitingToStart || done || receipt) return;
    const time = Date.now();
    if (page.deadline === null) {
      if (!document.hidden) save({ ...page, deadline: time + ROUND_MS });
      return;
    }
    setSeconds(Math.max(0, Math.ceil((page.deadline - time) / 1000)));
    expired();
  });
  useEffect(() => {
    if (waitingToStart || done || receipt) return;
    tick();
    const timer = window.setInterval(tick, 200);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [waitingToStart, done, receipt, index, page.deadline]);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (receipt || done || expired()) return;
    const result = appraise(page.draft, vault, banks[index], answers);
    if (typeof result === "string") {
      setNotice(result);
      input.current?.focus();
      return;
    }
    finishRound(result);
  }
  function openVault() {
    setSeconds(ROUND_MS / 1000);
    save({ ...page, receipt: false, deadline: Date.now() + ROUND_MS });
    setNotice("");
    requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));
  }
  async function share() {
    const text =
      "Word Heist #" +
      number +
      " 🥷 " +
      cracked +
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
              <Fingerprint size={23} />{" "}
              {game === 1 ? "The Daily Vaults" : "The Bonus Vaults"}
            </h2>
            <span className="mono">
              {limit === 3 ? "HEIST " + game + " OF 3" : "CASE #" + number}
            </span>
          </div>
          {receipt || done ? (
            <div className="receipt" key={"receipt" + index}>
              <div className="folio mono">
                <span />
                {done
                  ? "CASE CLOSED"
                  : "VAULT " + progress + (current ? " OPENED" : " CLOSED")}
                <span />
              </div>
              <div className="seal">
                {done ? (
                  <Coins size={38} />
                ) : current ? (
                  <UnlockKeyhole size={36} />
                ) : (
                  <Timer size={36} />
                )}
              </div>
              <h2>
                {done
                  ? clues.length || cracked < vaults.length
                    ? "Heist complete!"
                    : "Clean Getaway!"
                  : current
                    ? "Vault cracked."
                    : "Time’s up!"}
              </h2>
              {current ? (
                <>
                  <p className="result-word">
                    <strong>{current.word}</strong>
                  </p>
                  <div className="payout-result">
                    <div className="find-rarity">
                      <span className="mono">
                        {tiers[current.tier].name.toUpperCase()} FIND
                      </span>
                      <span className="rarity-rank">
                        {rarityText(current.rarityRank, current.tied, poolSize)}
                      </span>
                    </div>
                    <b>+{money(current.cash)}</b>
                  </div>
                </>
              ) : (
                <p className="result-word">
                  Time ran out. This vault closed for $0.
                </p>
              )}
              {done && (
                <>
                  <p className="result-word">
                    You cracked {cracked} of {vaults.length} vaults.
                  </p>
                  <div className="payout-result">
                    <span className="mono">TOTAL HAUL</span>
                    <b>{money(total)}</b>
                  </div>
                </>
              )}
              {done ? (
                <>
                  {game === limit && (
                    <p className="result-word">
                      Your next daily heist opens at midnight.
                    </p>
                  )}
                  <div className="heist-actions">
                    {game < limit && (
                      <button ref={next} className="steal" onClick={nextHeist}>
                        Next heist <ArrowRight size={18} />
                      </button>
                    )}
                    <button
                      ref={game === limit ? next : undefined}
                      className={game === limit ? "steal" : "help"}
                      onClick={share}
                    >
                      <Share2 size={17} /> Share result
                    </button>
                  </div>
                </>
              ) : (
                <button ref={next} className="steal" onClick={openVault}>
                  Next vault <ArrowRight size={18} />
                </button>
              )}
            </div>
          ) : waitingToStart ? (
            <div className="receipt">
              <div className="seal" aria-hidden="true">
                <LockKeyhole size={36} />
              </div>
              <h2>Ready for the heist?</h2>
              <p className="result-word">
                {limit === 3 && game === 1 && (
                  <>Play three heists today, then one each day. </>
                )}
                Start to reveal the first question. You’ll have 30 seconds to
                answer.
              </p>
              <button className="steal" onClick={openVault}>
                Start heist <ArrowRight size={18} />
              </button>
            </div>
          ) : (
            <>
              <div className="challenge">
                <div className="folio mono">
                  <span /> VAULT {progress} OF{" "}
                  {String(vaults.length).padStart(2, "0")} <span />
                </div>
                <div
                  role="timer"
                  aria-label="Time remaining"
                  className={
                    "vault-timer mono" + (seconds <= 10 ? " urgent" : "")
                  }
                >
                  <Timer size={16} aria-hidden="true" /> <span>{seconds}s</span>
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
                      if (expired()) return;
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
                    if (expired()) return;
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
              {vaults.map((entryVault, i) => {
                const a = answers[i];
                const inPlay = !waitingToStart && i === index;
                return (
                  <li
                    key={i}
                    className={
                      a
                        ? "banked"
                        : a === null
                          ? "missed"
                          : inPlay
                            ? "active"
                            : ""
                    }
                  >
                    <span className="ledger-icon">
                      {a ? (
                        <Check size={15} />
                      ) : a === null ? (
                        <Timer size={15} />
                      ) : inPlay ? (
                        <KeyRound size={15} />
                      ) : (
                        <LockKeyhole size={14} />
                      )}
                    </span>
                    <div>
                      <span className="mono">VAULT 0{i + 1}</span>
                      {a !== undefined && (
                        <span className="ledger-question">
                          <Question vault={entryVault} />
                        </span>
                      )}
                      {a && <b>{a.word}</b>}
                      {a === null && <b>Timed out</b>}
                    </div>
                    {a && (
                      <span className="ledger-rank">
                        {rarityText(a.rarityRank, a.tied, poolSizes[i])}
                      </span>
                    )}
                    <span className="ledger-amount">
                      {a
                        ? "+" + money(a.cash)
                        : a === null
                          ? "$0"
                          : inPlay
                            ? "In play"
                            : "Locked"}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="stats">
              <span>
                <Flame size={16} /> {streak(day, cracked === vaults.length)}-day
                streak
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
              <h2>Payout scale</h2>
            </div>
            {!waitingToStart && (
              <p className="pool-size">
                Rarity is ranked within this vault’s{" "}
                {poolSize.toLocaleString("en-US")} entries.
              </p>
            )}
            <div className="rate-grid">
              <div>
                <span>Most common</span>
                <b>$1</b>
              </div>
              <div>
                <span>Rarest</span>
                <b>$1,000</b>
              </div>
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
