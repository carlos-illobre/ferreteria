// CU-06 RF-IN-14 RF-LP-08
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import { Chip, Help } from "@lib/ui/index";
import { SupplierButton } from "@domain/SupplierPicker/SupplierButton";
import { filterProducts } from "../filterProducts";
import { stockFilters } from "../stockFilters";
import { useCatalog } from "../useCatalog";
import styles from "./CatalogDesktop.module.css";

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

// How many of all the products are in sight.
const Count = (): JSX.Element => {
  const catalog = useCatalog();
  const shown = catalog.shown.value.length;
  const total = formatThousands(catalog.data.total);
  return (
    <span class={styles.count} title={shown ? `Se ven ${shown} de los ${total} productos` : undefined}>
      {shown ? `${shown} de ${total}` : ""}
    </span>
  );
};

// The stock filters go with the supplier one; each chip says how many products it leaves (the search
// apart: docs/ux/maqueta catalog.html renderChips).
export const CatalogTools = (): JSX.Element => {
  const catalog = useCatalog();
  const countOf = (stock: (typeof stockFilters)[number]["value"]): number =>
    filterProducts(catalog.products.value, { stock, supplier: catalog.supplier.value, query: "" }).length;
  return (
    <div class={styles.tools}>
      <div class={styles.chips}>
        {stockFilters.map(({ value, label }) => (
          <Chip
            key={value}
            isSelected={catalog.stock.value === value}
            count={countOf(value)}
            onClick={() => catalog.pickStock(value)}
          >
            {label}
          </Chip>
        ))}
      </div>
      <SupplierButton
        supplier={catalog.supplier.value}
        allLabel="Todos los proveedores"
        class={styles.supplier}
        onOpen={(anchor) => (catalog.supplierAnchor.value = anchor)}
      />
      <StockHelp />
      <Count />
    </div>
  );
};
