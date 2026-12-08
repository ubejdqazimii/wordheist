import { categoryPrompt, ruleText, type Vault } from "./puzzles";

export function Question({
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
