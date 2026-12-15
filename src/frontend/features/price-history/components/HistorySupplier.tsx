// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { SupplierSelect } from "@domain/SupplierPicker/SupplierSelect";
import { useHistory } from "../useHistory";

// About 20 suppliers: a search and a list of fixed height (docs/ux/maqueta price-history.html pickSup);
// each says when its last list came.
export const HistorySupplier = ({ class: className }: { class?: string | undefined }): JSX.Element => {
  const history = useHistory();
  const subOf = (supplier: string): string => {
    const last = history.data.imports.find((each) => each.supplier === supplier);
    return last ? `Última: ${last.importedAt}` : "Sin importaciones";
  };
  return (
    <SupplierSelect
      supplier={history.supplier.value}
      suppliers={history.data.suppliers}
      allLabel="Todos los proveedores"
      subOf={subOf}
      class={className}
      onPick={history.pickSupplier}
    />
  );
};
