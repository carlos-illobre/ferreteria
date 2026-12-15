// CU-06 RF-VE-01 RF-LP-17
import type { JSX } from "preact";
import { useCatalog } from "../useCatalog";
import { CatalogRow } from "./CatalogRow";
import styles from "./CatalogTable.module.css";

// The products of the page with their supplier, stock and list price (RF-LP-17: the sale price is in
// the side card, with its formula).
export const CatalogTable = (): JSX.Element => {
  const catalog = useCatalog();
  return (
    <div class={styles.wrap}>
      <table class={styles.table}>
        <thead>
          <tr>
            <th>Producto</th>
            <th>Proveedor</th>
            <th class={styles.r}>Stock</th>
            <th class={styles.r}>Precio de lista</th>
          </tr>
        </thead>
        <tbody key={catalog.filterKey.value}>
          {catalog.shown.value.map((product) => (
            <CatalogRow key={product.id} product={product} isOpen={product.id === catalog.openId.value} />
          ))}
        </tbody>
      </table>
    </div>
  );
};
