// Tests only (ADR-0046): what the band says, from a quiet device with internet and nothing waiting.
import type { KeptHere } from "./keptHere";
import { offlineBand, type OfflineNow } from "./offlineBand";

const nothing: KeptHere = { sales: [], others: 0, unreadable: [], closedAccount: [], leftBehind: 0 };
const kept = (count: number, rest: Partial<KeptHere> = {}): KeptHere => ({
  ...nothing,
  sales: Array.from({ length: count }, (_, at) => ({
    ...{ id: String(at), at: "2026-12-16T13:52:00.000Z", products: 1 },
    ...{ paymentMethod: "cash" as const, total: 1000 },
  })),
  ...rest,
});
const quiet: OfflineNow = {
  ...{ isCut: false, isReady: true, limit: "far", hours: 12, heardAt: "10:40", until: "22:40" },
  ...{ kept: nothing, sending: null, told: null, isEntryReady: false },
  ...{ hasOthers: false, isRefused: false, yesterday: "2026-12-15" },
};
const says = (now: Partial<OfflineNow>): [string, string, string, string?] | null => {
  const band = offlineBand({ ...quiet, ...now });
  if (!band) return null;
  const said: [string, string, string] = [band.tone, band.head, band.rest];
  return band.action ? [...said, `${band.action.label} → ${band.action.opens}`] : said;
};

export const bandTest = { kept, says };
