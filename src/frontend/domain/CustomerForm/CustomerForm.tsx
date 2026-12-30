// CU-14 RF-CC-01 RF-VE-03 RNF-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { FormDialog } from "@modules/ui-kit/client/ui/index";
import type { CustomerFields } from "@shared/customers/types";
import { CustomerFormFields } from "./CustomerFormFields";

export interface CustomerFormProps {
  title: string;
  subtitle?: string;
  value: CustomerFields;
  // Gets the fields as typed, trimmed; the CUIT only with invoice A.
  onSave: (fields: CustomerFields) => void;
  onClose: () => void;
}

const cleaned = (fields: CustomerFields): CustomerFields => ({
  ...fields,
  name: fields.name.trim(),
  description: fields.description.trim(),
  cuit: fields.invoiceType === "A" ? fields.cuit?.trim() || null : null,
});

// «Nuevo cliente» and «Editar el cliente»: the same form, a dialog on the computer and a sheet on the
// phone. Only the name is needed to save.
export const CustomerForm = ({ title, subtitle, value, onSave, onClose }: CustomerFormProps): JSX.Element => {
  const [fields, setFields] = useState(value);
  const save = (): void => {
    onClose();
    onSave(cleaned(fields));
  };
  return (
    <FormDialog
      title={title}
      {...(subtitle ? { subtitle } : {})}
      icon="user-plus"
      problems={fields.name.trim() === "" ? [{ id: "customer-name", name: "el nombre" }] : []}
      onSave={save}
      onClose={onClose}
    >
      <CustomerFormFields
        value={fields}
        onChange={(patch) => setFields({ ...fields, ...patch })}
        onEnter={save}
      />
    </FormDialog>
  );
};
