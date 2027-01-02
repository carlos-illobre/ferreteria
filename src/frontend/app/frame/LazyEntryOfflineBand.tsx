// CU-25 (ADR-0060 §9): the band of Ingreso of selling without internet, fetched apart from the first load.
import type { JSX } from "preact";
import { useApart } from "@lib/apart/useApart";

const load = () => import("./EntryOfflineBand").then((m) => m.EntryOfflineBand);

export const LazyEntryOfflineBand = (): JSX.Element | null => {
  const Band = useApart(load);
  return Band && <Band />;
};
