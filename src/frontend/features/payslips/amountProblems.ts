// RF-RS-04 RF-RS-26 RF-GE-14: an amount that somebody writes in a receipt.
import { centsSchema } from "@modules/payslip/shared/amountSchemas";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { boxProblems } from "./boxProblems";
import { fieldKinds } from "./fieldKinds";
import { wrongTexts } from "./wrongTexts";

export const amountProblems = (id: string, typed: string): FormProblem[] =>
  boxProblems([
    {
      id,
      name: "el importe",
      typed,
      read: fieldKinds.money.read,
      schema: centsSchema,
      wrong: wrongTexts.money,
    },
  ]);
