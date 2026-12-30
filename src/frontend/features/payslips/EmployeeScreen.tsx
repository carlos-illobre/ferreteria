// CU-26 RF-RS-09 RF-RS-56 RF-RS-57 RF-RS-59 RF-RS-60 RF-RS-63: Empleado: what they cost, their data and what the accountant fills in.
import type { JSX } from "preact";
import { useRoute } from "preact-iso";
import type { StoredBusiness } from "@modules/payslip/shared/payrollViews";
import { Stack } from "@modules/ui-kit/client/ui/index";
import type { EmployeeData } from "@shared/payslips/types";
import { getEmployee, getPeople } from "./api";
import { askedSettings } from "./askedSettings";
import { AccountantCard } from "./components/AccountantCard";
import { EmployeeCost } from "./components/EmployeeCost";
import { EmployeeFacts } from "./components/EmployeeFacts";
import { EmployeePhones } from "./components/EmployeePhones";
import { PayrollScreen } from "./components/PayrollScreen";
import { plainName } from "@shared/payslips/plainName";
import { sayOfEmployee } from "./sayOfEmployee";
import styles from "./Payslips.module.css";

const load = async (id: string): Promise<EmployeeData & { businesses: StoredBusiness[] }> => {
  const [data, { businesses }] = await Promise.all([getEmployee(id), getPeople()]);
  return { ...data, businesses };
};

export const EmployeeScreen = (): JSX.Element => {
  const id = useRoute().params["id"] ?? "";
  return (
    <PayrollScreen load={() => load(id)} of={id}>
      {({ employee, business, businesses, ordinary, settings, month, phones }, reload) => (
        <div class={styles.cards}>
          <Stack isOneColumn>
            <EmployeeCost month={ordinary} />
            <EmployeeFacts {...{ employee, business, businesses, reload }} />
            <EmployeePhones {...{ employee, phones, reload }} />
          </Stack>
          <AccountantCard
            owner={{ id, name: plainName(employee.name) }}
            settings={askedSettings(settings)}
            sayOf={sayOfEmployee({ month, ordinary })}
            {...{ month, reload }}
          />
        </div>
      )}
    </PayrollScreen>
  );
};
