// ADR-0067 §3: the columns and the sheets of a shipped recipe nobody reads, said once by whoever wrote it.
import type { CauseKind, Ruling } from "./causeTypes";

export const notNeeded = (kind: Extract<CauseKind, "columns" | "sheet">, titles: string[]): Ruling => ({
  ...{ key: kind, kind, choice: { kind: "notNeeded" }, rowKeys: [], titles },
  ...{ asked: "", answered: "", userId: null, at: "", place: null },
});
