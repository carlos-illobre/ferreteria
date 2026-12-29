// RF-RS-57 RF-GE-14: what keeps the answer about the pay over the agreement: nobody picked it, or its amount cannot be known yet.
import type { WorkedExtra } from "@modules/payslip/shared/payrollViews";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";

const id = "agreed-kind";

// worked: undefined while it is being worked out.
const waitingFor = (worked: WorkedExtra | undefined): FormProblem[] => {
  if (worked?.lacking.length === 0) return [];
  const line = worked ? "Primero hay que confirmar lo que dice arriba." : "Se está calculando el importe.";
  return [{ id, name: "", line }];
};

export const agreedKindProblems = (kind: string | null, worked: WorkedExtra | undefined): FormProblem[] => {
  if (kind === null) return [{ id, name: "elegir una de las dos" }];
  return kind === "voluntary" ? waitingFor(worked) : [];
};
