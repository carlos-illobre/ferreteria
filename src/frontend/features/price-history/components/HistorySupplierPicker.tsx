// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { SupplierPicker } from "@domain/SupplierPicker/SupplierPicker";
import { useHistory } from "../useHistory";

// About 20 suppliers: a search and a list of fixed height (docs/ux/maqueta price-history.html pickSup).
export const HistorySupplierPicker = (): JSX.Element | null => {
  const history = useHistory();
  const anchor = history.supplierAnchor.value;
  if (!anchor) return null;
  const subOf = (supplier: string): string => {
    const last = history.data.imports.find((each) => each.supplier === supplier);
    return last ? `Última: ${last.importedAt}` : "Sin importaciones";
  };
  return (
    <SupplierPicker
      anchor={anchor}
      suppliers={history.data.suppliers}
      selected={history.supplier.value}
      allLabel="Todos los proveedores"
      subOf={subOf}
      onPick={history.pickSupplier}
      onClose={() => (history.supplierAnchor.value = null)}
    />
  );
};
