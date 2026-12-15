import { effect } from "@preact/signals";
import { sentReports, type SentReport } from "@domain/ReportShot/sentReports";
import type { Report } from "@shared/feedback/types";
import type { Feedback } from "./createFeedback";

// The screens a report can come from, by title (feedback.html SCREENS).
const paths: Record<string, string> = {
  Vender: "/sell",
  Inventario: "/count",
  Planillas: "/lists",
  Productos: "/catalog",
  Clientes: "/customers",
  "Ventas del día y caja": "/sales",
};

const toReport = (sent: SentReport): Report => ({
  id: sent.id,
  kind: sent.kind,
  state: "open",
  message: sent.message,
  from: sent.from,
  fromPath: paths[sent.from] ?? null,
  who: sent.who,
  when: "Recién",
  shots: sent.shots,
});

// RF-EM-02: what was reported in this visit goes on top, newest first; one sent while Sugerencias is
// open (from the header's button) shows at once, opened (feedback.html newReport). Returns the stop.
export const followSent = (store: Feedback): (() => void) => {
  let isLive = false;
  return effect(() => {
    const known = new Set(store.items.peek().map(({ id }) => id));
    const added = sentReports.value.filter(({ id }) => !known.has(id)).map(toReport);
    if (added.length) store.items.value = [...added, ...store.items.peek()];
    if (isLive && added[0]) {
      store.state.value = "open";
      store.openId.value = added[0].id;
    }
    isLive = true;
  });
};
