import { categoryCatalog } from "./categories";
import { banksForRun, type Bank, type BankFile, type edition } from "./game";
import { runForSave, type Vault } from "./puzzles";
import type { SaveFormat } from "./saves";

const files = import.meta.glob<{ default: BankFile }>("./data/vaults/*.json");

export function vaultsForEdition(
  issue: ReturnType<typeof edition>,
  format: SaveFormat,
) {
  return format.legacySchedule
    ? runForSave(issue.pack, format.originalRounds, format.previousRounds)
    : issue.vaults;
}

export async function loadBanks(
  pack: number,
  vaults: Vault[],
  previousRounds: number,
) {
  const file = await files["./data/vaults/" + pack + ".json"]();
  return banksForRun(file.default, pack, vaults, previousRounds);
}

export function vaultPoolSizes(vaults: Vault[], banks: Bank[]) {
  return vaults.map((v, i) =>
    v.rule === "category"
      ? categoryCatalog(v.topic, v.filter).tiers.reduce(
          (count, entries) => count + entries.length,
          0,
        )
      : banks[i].size,
  );
}
