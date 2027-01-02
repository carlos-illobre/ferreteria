// CU-25, RF-SC-16 (ADR-0060 §5, §10): a sale made without internet that a person decides: every reason it was kept for, what it
// was, only as text, and «Registrar igual» or «No registrar». One that can never be recorded is only marked reviewed.
import { isRecordable } from "@modules/offline-queue/server/isRecordable";
import { whenText } from "@backend/app/whenText";
import { offlineAnomalyKinds } from "@shared/anomalies/kinds/offlineAnomalyKinds";
import { parsed, reviewOnly, type AnomalyLook, type LookFacts } from "./anomalyLook";

export const RECORD = "Registrar igual";
export const LEAVE_OUT = "No registrar";

const { offlineForReview: kind } = offlineAnomalyKinds;

// By the code of each reason (the module's and offlineSaleReasons').
const reasonTexts: Record<string, string> = {
  no_permission: "Cuando llegó, quien la hizo ya no tenía el permiso «Vender».",
  not_for_sale: "Hay productos que ya no están a la venta.",
  account_not_allowed: "El cliente no puede comprar a cuenta.",
  closedKey: "Llegó mucho después de hacerse, o su cuenta ya no estaba.",
  unknownKind: "Esta versión de la aplicación no sabe registrarla.",
  product_not_found: "Hay productos que ya no existen: cargala en papel.",
  customer_not_found: "El cliente ya no existe: cargala en papel.",
  unit_changed: "Hay productos que nunca se vendieron en esa unidad: cargala en papel.",
  line_without_price: "Hay productos sin precio: cargala en papel.",
  malformed: "Lo que llegó no se puede leer como una venta.",
  repeated: "Ya hay otra venta con ese mismo número.",
};
const unknownReason = "No se pudo registrar sola.";

// Whoever decides, they would stop it again.
const impossible = ["product_not_found", "customer_not_found", "line_without_price", "unit_changed"];

const canRecord = (reasons: string[]): boolean =>
  isRecordable(reasons) && !reasons.some((reason) => impossible.includes(reason));

const pending = "Se cobró, pero todavía no está registrada: el stock y la caja no la cuentan.";

export const offlineReviewLook = ({ subject, data, at, now }: LookFacts): AnomalyLook => {
  const base = { kind: "offline", title: kind.title, what: subject } as const;
  const facts = parsed(kind.data, data);
  if (!facts) return reviewOnly({ ...base, alt: "Ver las ventas", origin: "/sales" });
  const why = facts.reasons.map((reason) => reasonTexts[reason] ?? unknownReason);
  const detail = {
    type: "facts" as const,
    note: [...new Set(why), pending].join(" "),
    facts: [
      ["Hecha", whenText(new Date(facts.doneAt), now)] as [string, string],
      ["Llegó", whenText(at, now)] as [string, string],
      ...facts.facts,
    ],
  };
  return canRecord(facts.reasons)
    ? { ...base, detail, fix: RECORD, alt: LEAVE_OUT, origin: "", seen: facts.reasons }
    : reviewOnly({ ...base, alt: "Ver las ventas", origin: "/sales" }, detail);
};
