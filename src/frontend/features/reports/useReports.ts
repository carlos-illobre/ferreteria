import { useContext } from "preact/hooks";
import type { Reports } from "./createReports";
import { ReportsContext } from "./ReportsContext";

export const useReports = (): Reports => useContext(ReportsContext) as Reports;
