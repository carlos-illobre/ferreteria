// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { mockDelay } from "@lib/dev/mockDelay";
import type { Report, ReportState } from "@shared/feedback/types";
import type { ReportDraft } from "../reportDraft";
import { reports } from "./reports";

let nextId = 1;

export const listReports = async (): Promise<Report[]> => reports.map((report) => ({ ...report }));

// The spinner for a moment, as the backend takes; the captures are shown from the device.
export const sendReport: (sent: ReportDraft, key: string) => Promise<Report> = async ({ shots, ...draft }) =>
  mockDelay(600, {
    ...draft,
    id: `sent-${nextId++}`,
    state: "open",
    who: "usuario1@ejemplo.com",
    when: "Recién",
    shots: shots.map(({ name, image }) => ({ name, url: URL.createObjectURL(image) })),
  });

// RF-EM-03: saving a state takes a moment.
export const saveState: (reportId: string, state: ReportState) => Promise<void> = async () => mockDelay(600);
