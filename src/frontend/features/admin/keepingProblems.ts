// CU-21 RF-AU-16 RF-GE-14: which numbers of the activity record are out of their range, said next to «Guardar».
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import type { AuditKeeping } from "@shared/audit/keepingTypes";
import { boxIds } from "./boxIds";
import { keepingLooks } from "./keepingLooks";
import { keepingValue } from "./keepingValue";

export const keepingProblems = (
  data: AuditKeeping,
  typed: Record<"years" | "checkDays", string>,
): FormProblem[] =>
  (["years", "checkDays"] as const)
    .filter((id) => keepingValue(data[id], typed[id]) === null)
    .map((id) => ({
      id: boxIds.keeping(id),
      name: `«${keepingLooks[id].name}»`,
      wrong: `Tiene que estar entre ${data[id].min} y ${data[id].max}`,
    }));
