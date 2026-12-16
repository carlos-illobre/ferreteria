// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import type { Report } from "@shared/feedback/types";
import { reports } from "./reports";

// Mock data until the backend exists.
export const listReports = async (): Promise<Report[]> => reports.map((report) => ({ ...report }));

// RF-EM-03: the backend marks the report done (simulated: it takes a moment); it answers with the report.
export const saveDone = async (report: Report): Promise<Report> => mockDelay(600, report);
