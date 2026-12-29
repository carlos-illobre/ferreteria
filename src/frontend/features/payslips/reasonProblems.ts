// RF-RS-26 RF-RS-31 RF-GE-14: a reason that somebody has to write.
import { reasonSchema } from "@modules/payslip/shared/receiptSchemas";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { boxProblems } from "./boxProblems";
import { wrongTexts } from "./wrongTexts";

export const reasonProblems = (id: string, typed: string): FormProblem[] =>
  boxProblems([{ id, name: "el motivo", typed, schema: reasonSchema, wrong: wrongTexts.text }]);
