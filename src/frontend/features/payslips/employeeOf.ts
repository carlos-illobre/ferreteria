// RF-RS-09 RF-RS-11: what is typed of an employee as it is stored, with the day they left; null if something is missing or wrong.
import * as v from "valibot";
import { type EmployeeData, employeeSchema } from "@modules/payslip/shared/peopleSchemas";
import { fieldKinds } from "./fieldKinds";
import type { EmployeeDraft } from "./employeeDraftOf";

export const employeeOf = (draft: EmployeeDraft, leftOn: string | null): EmployeeData | null => {
  const { surname, firstName, email, startedOn, ...others } = draft;
  const names = [surname, firstName].map((name) => name.trim());
  if (names.includes("")) return null;
  const data = { ...others, name: names.join(", "), email: email.trim() || null, leftOn };
  const started = { startedOn: fieldKinds.day.read(startedOn.trim()) };
  const { success, output } = v.safeParse(employeeSchema, { ...data, ...started });
  return success ? output : null;
};
