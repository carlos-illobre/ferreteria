// A parameter changed, as Actividad says it (RF-AU-05, ADR-0050 §9; S4 UI-11): its value is in the parameter's own
// unit, never money. How long the activity is kept and how often it is checked say their name and unit («Años que se
// guarda la actividad: 10 años → 3 años»); the years kept while a lowering waits are the app's own, not a change of
// the person, and are not shown.
import type { AuditEntryChange, AuditFieldChange } from "@modules/audit/shared/types";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import type { ActivityChange, ActivityField } from "@shared/audit/types";

const words: Readonly<Record<string, { name: string; unit: [string, string] } | null>> = {
  "audit.years": { name: "Años que se guarda la actividad", unit: ["año", "años"] },
  "audit.chainCheckDays": { name: "Cada cuántos días se revisa el registro", unit: ["día", "días"] },
  "audit.yearsBefore": null,
};

const valueOf = (value: unknown, unit: [string, string] | undefined): string | undefined => {
  if (typeof value !== "number") return undefined;
  const number = value / 10_000;
  return unit === undefined
    ? formatDecimal(number)
    : `${formatDecimal(number)} ${number === 1 ? unit[0] : unit[1]}`;
};

const fieldOf = (
  name: string,
  change: AuditFieldChange | undefined,
  unit?: [string, string],
): ActivityField => {
  if (!Array.isArray(change)) return { name, isHidden: true };
  const [before, after] = (change as readonly [unknown, unknown]).map((value) => valueOf(value, unit));
  return { name, ...(before === undefined ? {} : { before }), ...(after === undefined ? {} : { after }) };
};

// null: not shown.
export const paramChange = (change: AuditEntryChange): ActivityChange | null => {
  const id = String(change.key?.["id"]);
  const said = words[id];
  if (said === null) return null;
  if (said === undefined)
    return { record: `Parámetro ${id}`, fields: [fieldOf("Valor", change.fields["value_e4"])] };
  return { record: "Actividad", fields: [fieldOf(said.name, change.fields["value_e4"], said.unit)] };
};
