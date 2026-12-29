// RF-RS-05 RF-RS-11 CU-26: the last day an employee worked; their receipts stay.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import { saveEmployee } from "../api";
import { employeeDraftOf } from "../employeeDraftOf";
import { employeeOf } from "../employeeOf";
import { fieldKinds } from "../fieldKinds";
import { leaveProblems } from "../leaveProblems";
import { plainName } from "../plainName";
import { savePayroll } from "../savePayroll";
import type { EmployeeDialogProps } from "./EmailDialog";
import { DateTextField } from "./DateTextField";
import { SaveDialog } from "./SaveDialog";

const whatFollows = (
  <>
    <Notice isInline icon="info">
      No aparece en los meses que siguen. Sus recibos quedan.
    </Notice>
    <Notice isInline icon="calculator">
      La liquidación final no la calcula la aplicación: la pone el contador en el recibo de su último mes.
    </Notice>
  </>
);

export const LeaveDialog = ({ employee, reload, onClose }: EmployeeDialogProps): JSX.Element => {
  const { id, version: seen, leftOn } = employee;
  const [typed, setTyped] = useState(leftOn ? dayMonthYear(leftOn) : "");
  const day = fieldKinds.day.read(typed.trim()) as string | undefined;
  const dataWith = (left: string | null) => employeeOf(employeeDraftOf(employee), left);
  const save = (left: string | null): void => {
    const data = dataWith(left);
    if (!data) return;
    void savePayroll((key) => saveEmployee({ id, seen, data }, key), {
      ...{ failed: "No se pudo guardar la salida", saved: "Se guardó", reload },
    });
  };
  const stay = (): void => {
    onClose();
    save(null);
  };
  return (
    <SaveDialog
      {...{ title: "Dejó de trabajar", subtitle: plainName(employee.name), icon: "user-minus", onClose }}
      start={
        leftOn && (
          <Button variant="plain" onClick={stay}>
            Sigue trabajando
          </Button>
        )
      }
      problems={leaveProblems(typed, employee.startedOn)}
      onSave={() => save(day ?? null)}
    >
      <DateTextField
        {...{ id: "employee-left", label: "Último día que trabajó", value: typed, min: employee.startedOn }}
        onInput={setTyped}
      />
      {whatFollows}
    </SaveDialog>
  );
};
