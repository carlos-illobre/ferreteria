// CU-06 RF-LP-08
import type { JSX } from "preact";
import { SupplierPicker } from "@domain/SupplierPicker/SupplierPicker";
import { useCatalog } from "../useCatalog";

const productsText = (count: number): string =>
  count ? `${count} ${count === 1 ? "producto" : "productos"}` : "Sin productos";

// About 20 suppliers: a search and a list of fixed height (docs/ux/maqueta catalog.html pickSup).
export const SupplierFilter = (): JSX.Element | null => {
  const catalog = useCatalog();
  const anchor = catalog.supplierAnchor.value;
  if (!anchor) return null;
  const countOf = (supplier: string): number =>
    catalog.products.value.filter((product) => product.supplier === supplier).length;
  return (
    <SupplierPicker
      anchor={anchor}
      suppliers={catalog.data.suppliers}
      selected={catalog.supplier.value}
      allLabel="Todos los proveedores"
      subOf={(supplier) => productsText(countOf(supplier))}
      onPick={catalog.pickSupplier}
      onClose={() => (catalog.supplierAnchor.value = null)}
    />
  );
};
