// CU-26 RF-RS-07 RF-RS-30: a new business, or the data of one, as the receipt shows them.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { StoredBusiness } from "@modules/payslip/shared/payrollViews";
import type { BusinessData } from "@modules/payslip/shared/peopleSchemas";
import { saveBusiness } from "../api";
import { type BusinessDraft, businessDraftOf } from "../businessDraftOf";
import { businessOf } from "../businessOf";
import { businessProblems } from "../businessProblems";
import { savePayroll } from "../savePayroll";
import { DateTextField } from "./DateTextField";
import { SaveDialog } from "./SaveDialog";
import { TextField } from "./TextField";

export interface BusinessFormProps {
  // Null for a new one.
  business: StoredBusiness | null;
  // With the id of the one saved.
  onSaved: (id: string) => void;
  onClose: () => void;
}

const fields = [
  { key: "tradeName", label: "Nombre de fantasía", maxLength: 50, isOptional: true },
  { key: "legalName", label: "Razón social", maxLength: 80 },
  { key: "taxId", label: "CUIT", placeholder: "30-12345678-1", checked: "taxId" },
  { key: "address", label: "Domicilio", maxLength: 120 },
  // RF-RS-66: empty, its address.
  {
    key: "paymentPlace",
    label: "Lugar de pago",
    placeholder: "El domicilio",
    maxLength: 80,
    isOptional: true,
  },
] as const;
const blank: BusinessDraft = {
  legalName: "",
  tradeName: "",
  taxId: "",
  address: "",
  paymentPlace: "",
  firstMonth: "",
};

interface Saving extends Pick<BusinessFormProps, "business" | "onSaved"> {
  data: BusinessData;
}

const saveIt = ({ business, data, onSaved }: Saving): void => {
  const { id = null, version: seen = null } = business ?? {};
  // A new one gets its id when it is saved.
  let saved = id ?? "";
  const send = async (key: string): Promise<void> => {
    saved = (await saveBusiness({ id, seen, data }, key)).id;
  };
  void savePayroll(send, {
    ...{ failed: "No se pudo guardar el comercio", saved: "Se guardó el comercio" },
    reload: () => onSaved(saved),
  });
};

export const BusinessForm = ({ business, onSaved, onClose }: BusinessFormProps): JSX.Element => {
  const [draft, setDraft] = useState(business ? businessDraftOf(business) : blank);
  const data = businessOf(draft);
  return (
    <SaveDialog
      {...{ title: business ? "Datos del comercio" : "Nuevo comercio", icon: "store", onClose }}
      problems={businessProblems(draft)}
      onSave={() => data && saveIt({ business, data, onSaved })}
    >
      {fields.map(({ key, ...field }) => (
        <TextField
          key={key}
          {...field}
          id={`business-${key}`}
          value={draft[key]}
          onInput={(value) => setDraft({ ...draft, [key]: value })}
        />
      ))}
      {/* RF-RS-30: no receipts of the months before it. */}
      <DateTextField
        {...{ kind: "month", id: "business-firstMonth", label: "Primer mes acá", value: draft.firstMonth }}
        onInput={(firstMonth) => setDraft({ ...draft, firstMonth })}
      />
    </SaveDialog>
  );
};
