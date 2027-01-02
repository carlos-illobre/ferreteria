// CU-04 RF-LP-21: what the sheets on their way say on any screen, fetched apart from the first load.
import type { JSX } from "preact";
import { useApart } from "@lib/apart/useApart";

const load = () => import("./SheetNotices").then((m) => m.SheetNotices);

export const LazySheetNotices = (): JSX.Element | null => {
  const Notices = useApart(load);
  return Notices && <Notices />;
};
