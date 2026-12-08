import { useEffect, useState, type ReactNode } from "react";
import { Check, Coins, KeyRound, LockKeyhole, Timer } from "lucide-react";
import { editionForDay, money, type Answer } from "./game";
import {
  previousHeists,
  readPage,
  savedFormat,
  saveKey,
  type HeistId,
} from "./saves";
import type { Vault } from "./puzzles";
import { Question } from "./Question";
import { rarityText } from "./scoring";
import { loadBanks, vaultsForEdition, vaultPoolSizes } from "./vaultData";

type LedgerData = {
  answers: (Answer | null)[];
  vaults: Vault[];
  poolSizes: number[];
};
export function haulTotal(answers: LedgerData["answers"]) {
  return answers.reduce((sum, a) => sum + (a?.cash ?? 0), 0);
}
export function LedgerEntries({
  answers,
  vaults,
  poolSizes,
  activeIndex,
}: LedgerData & { activeIndex?: number }) {
  const total = haulTotal(answers);
  return (
    <>
      <div className="balance">
        <div className="mono">TOTAL HAUL</div>
        <strong>{money(total)}</strong>
      </div>
      <ol className="ledger">
        {vaults.map((entryVault, i) => {
          const a = answers[i];
          const inPlay = i === activeIndex;
          return (
            <li
              key={i}
              className={
                a ? "banked" : a === null ? "missed" : inPlay ? "active" : ""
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
    </>
  );
}
function PreviousLedger({ day, game }: HeistId) {
  const [ledger, setLedger] = useState<LedgerData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const issue = editionForDay(day, game);
    const format = savedFormat(day, game);
    const vaults = vaultsForEdition(issue, format);
    loadBanks(issue.pack, vaults, format.previousRounds)
      .then((banks) => {
        if (!active) return;
        const { answers } = readPage(day, vaults, banks, game);
        setLedger({
          answers,
          vaults: vaults.slice(0, answers.length),
          poolSizes: vaultPoolSizes(vaults, banks),
        });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [day, game, attempt]);
  if (failed)
    return (
      <p role="status">
        Couldn’t load this ledger.{" "}
        <button
          className="help"
          onClick={() => {
            setFailed(false);
            setAttempt(attempt + 1);
          }}
        >
          Try again
        </button>
      </p>
    );
  if (!ledger) return <p role="status">Opening ledger…</p>;
  return <LedgerEntries {...ledger} />;
}

const dateLabel = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});
export function HaulLedger({
  day,
  game,
  children,
}: HeistId & { children: ReactNode }) {
  const [history] = useState(() => previousHeists({ day, game }));
  const [selected, setSelected] = useState("");
  const past = history.find((h) => saveKey(h.day, h.game) === selected);
  return (
    <section className="record">
      <div className="record-title">
        <h2>Haul Ledger</h2>
        <Coins size={20} />
      </div>
      {history.length > 0 && (
        <label className="ledger-picker">
          View ledger
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            <option value="">Current heist</option>
            {history.map((h) => {
              const key = saveKey(h.day, h.game);
              return (
                <option key={key} value={key}>
                  {dateLabel.format(h.day * 86400000)} ·{" "}
                  {h.game === 1 ? "Daily heist" : "Bonus heist " + (h.game - 1)}
                </option>
              );
            })}
          </select>
        </label>
      )}
      {past ? <PreviousLedger key={selected} {...past} /> : children}
    </section>
  );
}
