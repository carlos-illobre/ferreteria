// CU-16
// The period chosen and its numbers, for every piece of Reportes (read it with useReports).
import { createContext } from "preact";
import type { Reports } from "./createReports";

export const ReportsContext = createContext<Reports | null>(null);
