// RF-RS-09 RF-RS-11 RF-RS-45: an employee's data, and what each person may change of them.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { StoredBusiness, StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { Button, Card, CardBody, Facts } from "@modules/ui-kit/client/ui/index";
import { plainName } from "@shared/payslips/plainName";
import { EmailDialog } from "./EmailDialog";
import { EmployeeForm } from "./EmployeeForm";
import { LeaveDialog } from "./LeaveDialog";
import styles from "../Payslips.module.css";

export interface EmployeeFactsProps {
  employee: StoredEmployee;
  business: StoredBusiness;
  businesses: readonly StoredBusiness[];
  reload: () => void;
}

type Open = "data" | "email" | "leaving";

const Actions = ({ onOpen }: { onOpen: (what: Open) => void }): JSX.Element => (
  <div class={styles.wrap}>
    {canDo("payroll.manage") && (
      <>
        <Button icon="pencil" onClick={() => onOpen("data")}>
          Cambiar
        </Button>
        <Button icon="user-minus" onClick={() => onOpen("leaving")}>
          Dejó de trabajar
        </Button>
      </>
    )}
    {canDo("payroll.issue") && (
      <Button icon="mail" onClick={() => onOpen("email")}>
        Cambiar el correo
      </Button>
    )}
  </div>
);

const rowsOf = ({
  employee,
  business,
}: Pick<EmployeeFactsProps, "employee" | "business">): [string, string][] => {
  const { name, taxId, file, startedOn, leftOn, email } = employee;
  return [
    ["Nombre", plainName(name)],
    ["CUIL", taxId],
    ["Legajo", file],
    ["Ingresó el", dayMonthYear(startedOn)],
    ...(leftOn === null ? [] : [["Trabajó hasta el", dayMonthYear(leftOn)] as [string, string]]),
    ["Correo", email ?? "Sin correo"],
    ["Comercio", business.tradeName ?? business.legalName],
  ];
};

export const EmployeeFacts = ({
  employee,
  business,
  businesses,
  reload,
}: EmployeeFactsProps): JSX.Element => {
  const [open, setOpen] = useState<Open | null>(null);
  const layer = { employee, reload, onClose: () => setOpen(null) };
  return (
    <Card title="Sus datos">
      <CardBody>
        <Facts rows={rowsOf({ employee, business })} />
        <Actions onOpen={setOpen} />
      </CardBody>
      {open === "data" && <EmployeeForm {...layer} businesses={businesses} />}
      {open === "email" && <EmailDialog {...layer} />}
      {open === "leaving" && <LeaveDialog {...layer} />}
    </Card>
  );
};
