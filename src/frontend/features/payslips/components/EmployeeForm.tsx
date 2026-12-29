// CU-26 RF-RS-09 RF-RS-45: a new employee, or the data of one. The mail goes in only with a new one, and only from who may issue: it
// decides where receipts go; for the same reason, so does the CUIL of somebody who already has one.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import type { StoredBusiness, StoredEmployee } from "@modules/payslip/shared/payrollViews";
import { Field, Notice, Select } from "@modules/ui-kit/client/ui/index";
import type { EmployeeData } from "@modules/payslip/shared/peopleSchemas";
import { saveEmployee } from "../api";
import { type EmployeeDraft, employeeDraftOf } from "../employeeDraftOf";
import { employeeOf } from "../employeeOf";
import { employeeProblems } from "../employeeProblems";
import { savePayroll } from "../savePayroll";
import { DateTextField } from "./DateTextField";
import { SaveDialog } from "./SaveDialog";
import { TextField } from "./TextField";

export interface EmployeeFormProps {
  // Null for a new one.
  employee: StoredEmployee | null;
  businesses: readonly StoredBusiness[];
  reload: () => void;
  onClose: () => void;
}

type Set = (change: Partial<EmployeeDraft>) => void;

const blank = {
  ...{ surname: "", firstName: "", taxId: "", file: "", startedOn: "", email: "", businessId: "" },
};

const Names = ({ draft, set }: { draft: EmployeeDraft; set: Set }): JSX.Element => (
  <>
    <TextField
      {...{ id: "employee-surname", label: "Apellido", value: draft.surname, maxLength: 40 }}
      onInput={(surname) => set({ surname })}
    />
    <TextField
      {...{ id: "employee-name", label: "Nombre", value: draft.firstName, maxLength: 38 }}
      onInput={(firstName) => set({ firstName })}
    />
  </>
);

const Work = ({
  draft,
  set,
  businesses,
}: { draft: EmployeeDraft; set: Set } & Pick<EmployeeFormProps, "businesses">) => (
  <>
    <TextField
      {...{ id: "employee-file", label: "Legajo", value: draft.file, maxLength: 12 }}
      onInput={(file) => set({ file })}
    />
    <DateTextField
      {...{ id: "employee-start", label: "Ingresó el", value: draft.startedOn }}
      onInput={(startedOn) => set({ startedOn })}
    />
    <Field label="Comercio" for="employee-business">
      <Select
        id="employee-business"
        label="Comercio"
        value={draft.businessId}
        options={businesses.map(({ id, tradeName, legalName }) => ({
          value: id,
          label: tradeName ?? legalName,
        }))}
        onChange={(businessId) => set({ businessId })}
      />
    </Field>
  </>
);

const TaxId = ({
  draft,
  set,
  employee,
}: { draft: EmployeeDraft; set: Set } & Pick<EmployeeFormProps, "employee">) =>
  employee?.email && !canDo("payroll.issue") ? (
    <Notice isInline icon="info">{`CUIL ${draft.taxId}. Lo cambia quien puede emitir los recibos.`}</Notice>
  ) : (
    <TextField
      {...{ id: "employee-tax-id", label: "CUIL", value: draft.taxId, checked: "taxId" }}
      onInput={(taxId) => set({ taxId })}
    />
  );

const Mail = ({
  draft,
  set,
  employee,
}: { draft: EmployeeDraft; set: Set } & Pick<EmployeeFormProps, "employee">) =>
  !employee && canDo("payroll.issue") ? (
    <TextField
      {...{ id: "employee-email", label: "Correo", value: draft.email, maxLength: 120, isOptional: true }}
      onInput={(email) => set({ email })}
    />
  ) : null;

const saveIt = (employee: StoredEmployee | null, data: EmployeeData, reload: () => void): void => {
  const { id = null, version: seen = null } = employee ?? {};
  void savePayroll((key) => saveEmployee({ id, seen, data }, key), {
    ...{ failed: "No se pudo guardar el empleado", saved: "Se guardó el empleado", reload },
  });
};

const draftFor = ({
  employee,
  businesses,
}: Pick<EmployeeFormProps, "employee" | "businesses">): EmployeeDraft =>
  employee ? employeeDraftOf(employee) : { ...blank, businessId: businesses[0]?.id ?? "" };

export const EmployeeForm = (props: EmployeeFormProps): JSX.Element => {
  const { employee, businesses, reload, onClose } = props;
  const [draft, setDraft] = useState(draftFor(props));
  const set: Set = (change) => setDraft({ ...draft, ...change });
  const leftOn = employee && employee.leftOn;
  const save = (): void => {
    const data = employeeOf(draft, leftOn);
    if (data) saveIt(employee, data, reload);
  };
  const look = employee
    ? ({ title: "Datos del empleado", icon: "pencil" } as const)
    : ({ title: "Nuevo empleado", icon: "user-plus" } as const);
  return (
    <SaveDialog {...look} problems={employeeProblems(draft, leftOn)} onClose={onClose} onSave={save}>
      <Names draft={draft} set={set} />
      <TaxId {...{ draft, set, employee }} />
      <Work draft={draft} set={set} businesses={businesses} />
      <Mail {...{ draft, set, employee }} />
    </SaveDialog>
  );
};
