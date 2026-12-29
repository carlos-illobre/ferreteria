// RF-RS-09: what is wrong with a number or a day already typed whole; while it is being typed, nothing.
import { isTaxId } from "@modules/payslip/shared/isTaxId";
import { fieldKinds } from "./fieldKinds";

const checks = {
  taxId: {
    isWhole: (typed: string) => typed.replaceAll("-", "").length >= 11,
    isRight: isTaxId,
    problem: "Ese número no existe: revisalo.",
  },
  day: {
    isWhole: (typed: string) => typed.length >= 10,
    isRight: (typed: string) => fieldKinds.day.read(typed) !== undefined,
    problem: "Ese día no existe: se escribe dd/mm/aaaa.",
  },
};

export type Checked = keyof typeof checks;

export const typedProblem = (kind: Checked, typed: string): string | null => {
  const { isWhole, isRight, problem } = checks[kind];
  return isWhole(typed) && !isRight(typed) ? problem : null;
};
