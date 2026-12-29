// CU-25 (ADR-0060 §9): the band of Ingreso of selling without internet, fetched apart from the first load.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";

export const LazyEntryOfflineBand = (): JSX.Element | null => {
  const [Band, setBand] = useState<ComponentType | null>(null);
  useEffect(() => void import("./EntryOfflineBand").then((m) => setBand(() => m.EntryOfflineBand)), []);
  return Band && <Band />;
};
