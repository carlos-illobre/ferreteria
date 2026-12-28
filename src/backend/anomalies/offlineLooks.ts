// CU-25: how the anomalies of what was sold without internet show (RF-SC-15, RF-SC-16, RF-SC-18, RF-AN-03). They are only
// marked reviewed; the other button opens Ventas del día.
import { offlineAnomalyKinds as kinds } from "@shared/anomalies/kinds/offlineAnomalyKinds";
import type { AnomalyType } from "@shared/anomalies/types";
import { compare, parsed, reviewOnly, type Look } from "./anomalyLook";

const sales = { kind: "cash", alt: "Ver las ventas", origin: "/sales" } as const;

const noted =
  (title: string, note: string): Look =>
  ({ subject }) =>
    reviewOnly({ ...sales, title, what: subject }, { type: "facts", note, facts: [] });

const offlineForReview = noted(
  kinds.offlineForReview.title,
  "No se registró: el producto salió y la plata entró, así que el stock y la caja no van a coincidir.",
);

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

const offlineTotal: Look = ({ subject, data }) => {
  const facts = parsed(kinds.offlineTotal.data, data);
  const note = "El recargo o el redondeo cambiaron antes de que llegara: se registró lo que se cobró.";
  return reviewOnly(
    { ...sales, title: kinds.offlineTotal.title, what: subject },
    facts && compare(["Hoy sería", facts.expected], ["Se cobró", facts.charged], note),
  );
};

const offlineMissing = noted(
  kinds.offlineMissing.title,
  "El dispositivo las numeró, pero no llegaron: puede que se hayan borrado los datos del navegador.",
);

export const offlineLooks = {
  offlineForReview,
  offlineLate,
  offlineTime,
  offlineTotal,
  offlineMissing,
} satisfies Partial<Record<AnomalyType, Look>>;
