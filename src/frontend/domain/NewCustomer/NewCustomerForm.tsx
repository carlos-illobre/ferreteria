// CU-14 CU-09 RF-CC-01 RF-VE-04: «Nuevo cliente», in Clientes and from the sale in progress.
import type { JSX } from "preact";
import { CustomerForm } from "@domain/CustomerForm/CustomerForm";
import type { CustomerFields } from "@shared/customers/types";

export interface NewCustomerFormProps {
  // Coming from a search that found nothing, it starts with what was searched.
  name: string;
  onSave: (fields: CustomerFields) => void;
  onClose: () => void;
}

const blankOf = (name: string): CustomerFields => ({
  name,
  description: "",
  logoUrl: null,
  invoiceType: "B",
  cuit: null,
  canUseAccount: true,
});

export const NewCustomerForm = ({ name, onSave, onClose }: NewCustomerFormProps): JSX.Element => (
  <CustomerForm
    title="Nuevo cliente"
    subtitle="Para venderle con su factura o a cuenta"
    value={blankOf(name)}
    onSave={onSave}
    onClose={onClose}
  />
);
