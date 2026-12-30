// RF-GE-14 RF-VE-08 RF-IN-12: «Otro» without its reason written.
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { reasonText } from "./reasonText";

export const otherProblems = (id: string, reason: string, other: string): FormProblem[] =>
  reasonText(reason, other) === "" ? [{ id, name: "el motivo" }] : [];
