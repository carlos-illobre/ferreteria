// CU-06 RF-IN-14 RF-LP-08
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { formatThousands } from "@lib/format/formatThousands";
import { ChipGroup, Help, Toolbar } from "@lib/ui/index";
import { SupplierSelect } from "@domain/SupplierPicker/SupplierSelect";
import { filterProducts } from "../filterProducts";
import { stockFilters } from "../stockFilters";
import { useCatalog } from "../useCatalog";
import styles from "./CatalogTools.module.css";

const StockHelp = (): JSX.Element => (
  <Help title="Stock «Sin contar»">
    <p>
      <b>Sin contar</b> quiere decir que todavía no sabemos cuántos hay: nadie los contó.
    </p>
    <p>
      <b>Sin stock</b> es otra cosa: se contó y quedan cero.
    </p>
    <p>
      Se cuentan desde <b>Mercadería › Inventario</b>, de a poco.
    </p>
  </Help>
);

// About 20 suppliers: a search and a list of fixed height (docs/ux/maqueta catalog.html pickSup); each
// says how many products it has.
export const CatalogSupplier = ({ class: className }: { class: string | undefined }): JSX.Element => {
  const catalog = useCatalog();
  const countOf = (supplier: string): number =>
    catalog.products.value.filter((product) => product.supplier === supplier).length;
  const subOf = (supplier: string): string => {
    const count = countOf(supplier);
    return count ? countText(count, "producto") : "Sin productos";
  };
  return (
    <SupplierSelect
      supplier={catalog.supplier.value}
      suppliers={catalog.data.suppliers}
      allLabel="Todos los proveedores"
      subOf={subOf}
      class={className}
      onPick={catalog.pickSupplier}
    />
  );
};

// The stock filters go with the supplier one; each chip says how many products it leaves (the search
// apart: docs/ux/maqueta catalog.html renderChips). At the end, how many of all the products are in sight.
export const CatalogTools = (): JSX.Element => {
  const catalog = useCatalog();
  const shown = catalog.shown.value.length;
  const total = formatThousands(catalog.data.total);
  const countOf = (stock: (typeof stockFilters)[number]["value"]): number =>
    filterProducts(catalog.products.value, { stock, supplier: catalog.supplier.value, query: "" }).length;
  return (
    <Toolbar
      count={shown ? `${shown} de ${total}` : ""}
      countTitle={shown ? `Se ven ${shown} de los ${total} productos` : undefined}
    >
      <ChipGroup
        label="Stock"
        options={stockFilters.map((filter) => ({ ...filter, count: countOf(filter.value) }))}
        value={catalog.stock.value}
        isNowrap
        onChange={catalog.pickStock}
      />
      <CatalogSupplier class={styles.supplier} />
      <StockHelp />
    </Toolbar>
  );
};
