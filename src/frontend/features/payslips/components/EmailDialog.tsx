// RF-RS-45 RF-RS-46: where an employee's receipts go: changed on its own, by who may issue them.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { emailSchema } from "@modules/payslip/shared/peopleSchemas";
import { changeEmail } from "../api";
import { boxProblems } from "../boxProblems";
import { plainName } from "../plainName";
import { savePayroll } from "../savePayroll";
import { wrongTexts } from "../wrongTexts";
import { SaveDialog } from "./SaveDialog";
import { TextField } from "./TextField";

export interface EmployeeDialogProps {
  employee: StoredEmployee;
  reload: () => void;
  onClose: () => void;
}

export const EmailDialog = ({ employee, reload, onClose }: EmployeeDialogProps): JSX.Element => {
  const { id, version: seen } = employee;
  const [typed, setTyped] = useState(employee.email ?? "");
  const email = typed.trim() || null;
  const save = (): void =>
    void savePayroll((key) => changeEmail({ id, seen, email }, key), {
      ...{ failed: "No se pudo guardar el correo", saved: "Se guardó el correo", reload },
    });
  return (
    <SaveDialog
      {...{ title: "Correo", subtitle: plainName(employee.name), icon: "mail", onClose }}
      problems={boxProblems([
        {
          ...{ id: "employee-email", name: "el correo", typed, isOptional: true },
          ...{ schema: emailSchema, wrong: wrongTexts.email },
        },
      ])}
      onSave={save}
    >
      <TextField
        {...{ id: "employee-email", label: "A dónde le llegan los recibos", value: typed, maxLength: 120 }}
        isOptional
        onInput={setTyped}
      />
    </SaveDialog>
  );
};
