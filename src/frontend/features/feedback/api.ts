import { devCase } from "@lib/dev/devCase";
import type { Report } from "@shared/feedback/types";
import { reports } from "./mocks/reports";

// Mock data until the backend exists. ?case=empty (development only) is the mockup's «Sin reportes».
export const listReports = async (): Promise<Report[]> =>
  devCase() === "empty" ? [] : reports.map((report) => ({ ...report }));
