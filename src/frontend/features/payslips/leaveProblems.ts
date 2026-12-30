// RF-RS-11 RF-GE-14: the last day an employee worked.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { daySchema } from "@modules/payslip/shared/amountSchemas";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { boxProblems } from "./boxProblems";
import { fieldKinds } from "./fieldKinds";
import { wrongTexts } from "./wrongTexts";

export const leaveProblems = (typed: string, startedOn: string): FormProblem[] => {
  const box = { id: "employee-left", name: "la fecha", typed };
  const { read } = fieldKinds.day;
  const problems = boxProblems([{ ...box, read, schema: daySchema, wrong: wrongTexts.day }]);
  if (problems.length > 0 || String(read(typed.trim())) >= startedOn) return problems;
  const wrong = `Revisá el día: entró el ${dayMonthYear(startedOn)}.`;
  return [{ id: box.id, name: box.name, wrong }];
};
