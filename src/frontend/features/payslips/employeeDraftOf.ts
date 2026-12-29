// RF-RS-09: the form of an employee with their data. Surname and name are typed apart.
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { EmployeeData } from "@modules/payslip/shared/peopleSchemas";

export interface EmployeeDraft {
  surname: string;
  firstName: string;
  taxId: string;
  file: string;
  startedOn: string;
  email: string;
  businessId: string;
}

export const employeeDraftOf = (data: EmployeeData): EmployeeDraft => {
  const [surname = "", ...rest] = data.name.split(", ");
  return {
    ...{ surname, firstName: rest.join(", "), taxId: data.taxId, file: data.file },
    ...{ startedOn: dayMonthYear(data.startedOn), email: data.email ?? "", businessId: data.businessId },
  };
};
