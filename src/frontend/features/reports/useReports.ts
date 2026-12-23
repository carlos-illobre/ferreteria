// CU-16: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import type { Reports } from "./createReports";
import { ReportsContext } from "./ReportsContext";

export const useReports = (): Reports => useStore(ReportsContext);
