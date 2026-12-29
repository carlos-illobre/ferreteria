// RF-EM-01 ADR-0028 §6: one report is sent once, from «Reintentar» or from «Mandar» again, while it is the same one and has
// not gone.
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import type { Report } from "@shared/feedback/types";
import { sendReport } from "./api";
import type { ReportDraft } from "./reportDraft";

let last: { which: string; send: () => Promise<Report> } | null = null;

const whichOf = ({ shots, ...said }: ReportDraft): string =>
  JSON.stringify([said, shots.map(({ name, image }) => [name, image.size])]);

export const reportSend = {
  of: (draft: ReportDraft): (() => Promise<Report>) => {
    const which = whichOf(draft);
    if (last?.which !== which) last = { which, send: sameKey((key) => sendReport(draft, key)) };
    return last.send;
  },
  // It went: the same words later are another report.
  done: (): void => {
    last = null;
  },
};
