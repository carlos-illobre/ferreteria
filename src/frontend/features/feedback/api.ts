import { devCase } from "@lib/dev/devCase";
import { mockDelay } from "@lib/dev/mockDelay";
import type { Report } from "@shared/feedback/types";
import { reports } from "./mocks/reports";

// Mock data until the backend exists. ?case=empty (development only) is the mockup's «Sin reportes».
export const listReports = async (): Promise<Report[]> =>
  devCase() === "empty" ? [] : reports.map((report) => ({ ...report }));

// RF-EM-03: the backend marks the report done (simulated: it takes a moment, feedback.html Mock.busy);
// it answers with the report.
export const saveDone = async (report: Report): Promise<Report> => mockDelay(600, report);
