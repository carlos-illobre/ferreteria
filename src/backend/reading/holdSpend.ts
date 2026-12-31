// RNF-23, ADR-0034 §6: before asking a provider, the most the reading may cost is set aside, so readings at once never pass
// the month's cap together. null: it does not fit. Whoever asked lets it go once the cost is recorded. In this process's memory only: a
// restart leaves none behind, and the month's figures and the 80 % notice count only what was recorded.
import type { StartContext } from "@backend/app/featureModules";
import { spendAgainstCap } from "./monthSpend";
import type { ReaderInUse } from "./readerInUse";

interface Hold {
  usdE6: number;
}

const holds = new Set<Hold>();

export const holdSpend = async (
  run: StartContext,
  { plan, mostUsdE6 }: ReaderInUse,
): Promise<(() => void) | null> => {
  // One let go while the sum is read may not be in it yet: it counts too.
  const before = [...holds];
  const { spentUsdE6, capUsdE6 } = await spendAgainstCap(run, plan);
  // No await from here on: nobody else decides in between.
  const others = plan === "free" ? [] : [...new Set([...before, ...holds])];
  const taken = others.reduce((sum, { usdE6 }) => sum + usdE6, spentUsdE6);
  if (taken >= capUsdE6 || taken + mostUsdE6 > capUsdE6) return null;
  const hold: Hold = { usdE6: mostUsdE6 };
  holds.add(hold);
  return () => void holds.delete(hold);
};
