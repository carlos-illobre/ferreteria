// RF-RS-09 RF-GE-14: what is missing or wrong in the form of an employee.
import { employeeSchema } from "@modules/payslip/shared/peopleSchemas";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { type Box, boxProblems } from "./boxProblems";
import type { EmployeeDraft } from "./employeeDraftOf";
import { fieldKinds } from "./fieldKinds";
import { wrongTexts } from "./wrongTexts";

const { entries } = employeeSchema.pipe[0];

// leftOn: the last day they worked, which is changed on its own.
const readStart =
  (leftOn: string | null) =>
  (typed: string): unknown => {
    const day = fieldKinds.day.read(typed);
    return typeof day === "string" && leftOn !== null && day > leftOn ? undefined : day;
  };
const wrongStart = (typed: string): string =>
  fieldKinds.day.read(typed) === undefined
    ? wrongTexts.day
    : "Revisá el día: es después del último que trabajó.";

export const employeeProblems = (draft: EmployeeDraft, leftOn: string | null): FormProblem[] => {
  const startedOn = draft.startedOn.trim();
  const boxes: Box[] = [
    {
      ...{ id: "employee-surname", name: "el apellido", typed: draft.surname },
      ...{ schema: entries.name, wrong: wrongTexts.text },
    },
    {
      ...{ id: "employee-name", name: "el nombre", typed: draft.firstName },
      ...{ schema: entries.name, wrong: wrongTexts.text },
    },
    {
      ...{ id: "employee-tax-id", name: "el CUIL", typed: draft.taxId },
      ...{ schema: entries.taxId, wrong: wrongTexts.cuil },
    },
    {
      ...{ id: "employee-file", name: "el legajo", typed: draft.file },
      ...{ schema: entries.file, wrong: wrongTexts.text },
    },
    {
      ...{ id: "employee-start", name: "la fecha de ingreso", typed: startedOn },
      ...{ read: readStart(leftOn), schema: entries.startedOn, wrong: wrongStart(startedOn) },
    },
    {
      ...{ id: "employee-email", name: "el correo", typed: draft.email, isOptional: true },
      ...{ schema: entries.email, wrong: wrongTexts.email },
    },
  ];
  return boxProblems(boxes);
};
