// RF-RS-67 ADR-0063: the phones an employee opens their receipts with, and taking one off.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { LinkedPhone } from "@modules/payslip/shared/linkViews";
import type { StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { Button, Card, CardBody, ConfirmDialog, Notice, Stack } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { securityLimits } from "@shared/security/securityLimits";
import { shopTime } from "@shared/shopHours/shopTime";
import { unlinkPhone } from "../api";
import { savePayroll } from "../savePayroll";
import { LinkPhoneAction } from "./LinkPhoneAction";

interface PhoneProps {
  employee: StoredEmployee;
  reload: () => void;
}

const Phone = ({ employee, reload, phone }: PhoneProps & { phone: LinkedPhone }): JSX.Element => {
  const [isAsking, setAsking] = useState(false);
  const linkedAt = new Date(phone.linkedAt);
  // With the time, or two linked the same day would read the same.
  const when = `${dayMonthYear(shopTime.dayOf(linkedAt))} a las ${shopTime.clockOf(linkedAt)}`;
  const unlink = (): void => {
    setAsking(false);
    void savePayroll((key) => unlinkPhone({ employeeId: employee.id, phoneId: phone.id }, key), {
      ...{ failed: "No se pudo desvincular el celular", saved: "Celular desvinculado", reload },
    });
  };
  const action = canDo("payroll.issue") && (
    <Button size="sm" icon="x" onClick={() => setAsking(true)}>
      Desvincular
    </Button>
  );
  return (
    <>
      <Notice isInline icon="smartphone" action={action}>
        {`Vinculado el ${when}`}
      </Notice>
      {isAsking && (
        <ConfirmDialog
          {...{ title: "¿Desvincular el celular?", confirmLabel: "Desvincular", icon: "x" }}
          {...{ onConfirm: unlink, onClose: () => setAsking(false) }}
        >
          Ese celular no abre más sus recibos. Para volver a usarlo hay que vincularlo otra vez, en persona.
        </ConfirmDialog>
      )}
    </>
  );
};

export const EmployeePhones = ({
  phones,
  ...props
}: PhoneProps & { phones: readonly LinkedPhone[] }): JSX.Element => {
  const { id, name } = props.employee;
  return (
    <Card title="Celular para ver sus recibos">
      <CardBody>
        <Stack isOneColumn>
          {phones.length === 0 && (
            <p class={text.body}>
              Sin vincular. Hace falta para mandarle el recibo por correo: lo abre con su huella.
            </p>
          )}
          {phones.map((phone) => (
            <Phone key={phone.id} {...props} phone={phone} />
          ))}
          {phones.length < securityLimits.phonesPerEmployee && (
            <LinkPhoneAction {...{ id, name, onLinked: props.reload }} />
          )}
        </Stack>
      </CardBody>
    </Card>
  );
};
