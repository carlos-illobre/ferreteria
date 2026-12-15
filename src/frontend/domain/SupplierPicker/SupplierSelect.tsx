// CU-06 CU-12 CU-15 RF-LP-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { SupplierButton } from "./SupplierButton";
import { SupplierPicker, type SupplierPickerProps } from "./SupplierPicker";
import styles from "./SupplierPicker.module.css";

export interface SupplierSelectProps {
  // null: all of them.
  supplier: string | null;
  suppliers: string[];
  // With it the list starts with «all» (null) and the button says it while none is chosen.
  allLabel?: string;
  title?: string;
  subOf?: (supplier: string) => string;
  // As a form's field: full width, its text on the left (invoices.html review «Proveedor»).
  isField?: boolean;
  class?: string | undefined;
  onPick: (supplier: string | null) => void;
}

// The supplier's button with its picker, which keeps where it opened. Replaces the button + picker +
// anchor signal of features/catalog (CatalogTools, CatalogPhone, SupplierFilter, createCatalog
// supplierAnchor; allLabel, subOf), features/price-history (ImportsCard, HistoryPhone,
// HistorySupplierPicker, createHistory supplierAnchor; allLabel) and
// features/invoices/components/InvoiceReview.tsx Supplier (isField, title «Proveedor», no allLabel).
// Only the options given (exactOptionalPropertyTypes).
const optionsOf = ({ allLabel, title, subOf }: SupplierSelectProps): Partial<SupplierPickerProps> => ({
  ...(allLabel === undefined ? {} : { allLabel }),
  ...(title === undefined ? {} : { title }),
  ...(subOf ? { subOf } : {}),
});

export const SupplierSelect = (props: SupplierSelectProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const look = `${props.isField ? styles.field : ""} ${props.class ?? ""}`;
  return (
    <>
      <SupplierButton
        supplier={props.supplier}
        allLabel={props.allLabel ?? ""}
        class={look}
        onOpen={setAnchor}
      />
      {anchor && (
        <SupplierPicker
          anchor={anchor}
          suppliers={props.suppliers}
          selected={props.supplier}
          {...optionsOf(props)}
          onPick={props.onPick}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
};
