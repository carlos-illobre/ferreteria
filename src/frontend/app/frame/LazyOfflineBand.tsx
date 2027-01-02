// CU-25 (ADR-0060 §9): the band and the windows of selling without internet, fetched apart: the first load carries only this. Until
// they come, the band is the connection's.
import type { JSX } from "preact";
import { useApart } from "@lib/apart/useApart";
import { ConnectionBanner } from "./ConnectionBanner";

const load = () => import("./OfflineBand").then((m) => m.OfflineBand);

export const LazyOfflineBand = (): JSX.Element => {
  const Band = useApart(load);
  return Band ? <Band /> : <ConnectionBanner />;
};
