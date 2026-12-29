// CU-25: how the anomalies of what was sold without internet show (RF-SC-15, RF-SC-16, RF-SC-18, RF-AN-03). They are only
// marked reviewed; the other button opens Ventas del día. The one a person decides: offlineReviewLook.ts.
import { offlineAnomalyKinds as kinds } from "@shared/anomalies/kinds/offlineAnomalyKinds";
import type { AnomalyData, AnomalyType } from "@shared/anomalies/types";
import { percent } from "./anomalyFigures";
import { compare, parsed, reviewOnly, type Look } from "./anomalyLook";

const sales = { kind: "offline", alt: "Ver las ventas", origin: "/sales" } as const;

const noted =
  (title: string, note: string): Look =>
  ({ subject }) =>
    reviewOnly({ ...sales, title, what: subject }, { type: "facts", note, facts: [] });

const offlineLate: Look = ({ subject, data }) => {
  const isCashClosed = parsed(kinds.offlineLate.data, data)?.isCashClosed;
  const note = isCashClosed
    ? "La caja de ese día ya estaba cerrada: lo esperado al cierre no las contaba."
    : "Quedaron en el día en que se hicieron: los números de ese día cambiaron.";
  return reviewOnly(
    { ...sales, title: kinds.offlineLate.title, what: subject },
    { type: "facts", note, facts: [] },
  );
};

const offlineTime = noted(
  kinds.offlineTime.title,
  "El reloj del dispositivo no coincidía: la hora puede no ser exacta.",
);

const totalNote = (facts: AnomalyData<"offlineTotal">): string => {
  const { isExplained, surcharge, surchargeToday } = facts;
  if (!isExplained)
    return "El total no sale de los precios, el recargo ni el redondeo. Se registró lo que dijo el dispositivo: revisala con quien la hizo.";
  if (surcharge === surchargeToday)
    return "El redondeo cambió antes de que llegara: se registró lo que se cobró.";
  return `Se cobró con un recargo de ${percent(surcharge)} y hoy es de ${percent(surchargeToday)}: se registró lo que se cobró.`;
};

const offlineTotal: Look = ({ subject, data }) => {
  const facts = parsed(kinds.offlineTotal.data, data);
  return reviewOnly(
    { ...sales, title: kinds.offlineTotal.title, what: subject },
    facts && compare(["Hoy sería", facts.expected], ["Se cobró", facts.charged], totalNote(facts)),
  );
};

const offlineMissing = noted(
  kinds.offlineMissing.title,
  "El dispositivo las numeró, pero no llegaron: puede que se hayan borrado los datos del navegador.",
);

export const offlineLooks = {
  offlineLate,
  offlineTime,
  offlineTotal,
  offlineMissing,
} satisfies Partial<Record<AnomalyType, Look>>;
