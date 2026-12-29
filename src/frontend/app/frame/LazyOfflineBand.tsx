// CU-25 (ADR-0060 §9): the band and the windows of selling without internet, fetched apart: the first load carries only this. Until
// they come, the band is the connection's.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { ConnectionBanner } from "./ConnectionBanner";

export const LazyOfflineBand = (): JSX.Element => {
  const [Band, setBand] = useState<ComponentType | null>(null);
  useEffect(() => void import("./OfflineBand").then((m) => setBand(() => m.OfflineBand)), []);
  return Band ? <Band /> : <ConnectionBanner />;
};
