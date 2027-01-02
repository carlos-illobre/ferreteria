// RF-GE-14: what keeps «Guardar cambios» from saving, from top to bottom, each with the box it is in and, in a screen
// this long, the section where it is.
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { paramProblemText } from "@shared/admin/paramValue";
import type { ParamCell } from "@shared/admin/types";
import { boxIds } from "./boxIds";
import type { Admin } from "./createAdmin";
import { dayNames } from "./dayNames";
import { paramGroupsHere } from "./shownParamGroups";

// More than these are counted: the first one gets the cursor.
const mostNamed = 3;

export const PUBLIC_PROBLEM = "Tiene que ser un correo, como consultas@ejemplo.com";
export const HOURS_PROBLEM = "Tiene que cerrar después de abrir";

const sectionOf = (cell: ParamCell): string =>
  paramGroupsHere.find(({ blocks }) =>
    blocks.some((block) =>
      block.type === "value" ? block.cell === cell : block.type === "rows" && block.cells.includes(cell),
    ),
  )?.name as string;

export const adminProblems = (store: Admin): FormProblem[] => {
  const problems: FormProblem[] = [
    ...store.invalid.value.map((cell) => ({
      id: boxIds.param(cell.id),
      name: `«${cell.name}» (${sectionOf(cell)})`,
      wrong: paramProblemText(cell, store.typed.value[cell.id]),
    })),
    ...store.invalidDays.value.map((day) => ({
      id: boxIds.day(day),
      name: `el ${dayNames[day]?.toLowerCase()} (Horario del local)`,
      wrong: HOURS_PROBLEM,
    })),
    ...store.invalidPublic.value.map((id) => ({
      id: boxIds.publicData(id),
      name: "«Correo de Privacidad» (Datos públicos)",
      wrong: PUBLIC_PROBLEM,
    })),
  ];
  const [first, ...others] = problems;
  if (!first || problems.length <= mostNamed) return problems;
  return [{ ...first, line: `Revisá los ${problems.length} valores marcados.` }, ...others];
};
