// P-21 RF-AU-19 ADR-0050 §1.2 §8: how a target reads: its name then, or today's for a customer or a supplier (whose
// name the record never keeps), or that it was deleted; «(hoy: …)» when it was renamed since.
import type { ActivityTarget } from "@shared/audit/types";

export const targetLabel = ({ kindName, nameThen, nameNow }: ActivityTarget): string =>
  nameThen ?? nameNow ?? `${kindName} borrado`;

// «Mostrador», only when today's name is another.
export const targetToday = ({ nameThen, nameNow }: ActivityTarget): string | null =>
  nameThen !== null && nameNow !== null && nameNow !== nameThen ? nameNow : null;

// With its kind in front («Rol Cajero»), unless the name already says it («Venta 0187», «Cliente borrado»).
export const targetNamed = (target: ActivityTarget): string => {
  const label = targetLabel(target);
  const isKindSaid = label.toLowerCase().startsWith(target.kindName.toLowerCase());
  return isKindSaid ? `${label.charAt(0).toUpperCase()}${label.slice(1)}` : `${target.kindName} ${label}`;
};
