import { createContext } from "preact";
import type { Reports } from "./createReports";

// The period chosen and its numbers, for every piece of Reportes (read it with useReports).
export const ReportsContext = createContext<Reports | null>(null);
