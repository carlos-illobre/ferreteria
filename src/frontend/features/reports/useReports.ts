import { useStore } from "@lib/store/useStore";
import type { Reports } from "./createReports";
import { ReportsContext } from "./ReportsContext";

export const useReports = (): Reports => useStore(ReportsContext);
