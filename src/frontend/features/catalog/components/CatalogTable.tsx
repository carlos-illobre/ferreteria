// CU-06 RF-VE-01 RF-LP-17
import type { JSX } from "preact";
import { Table, useMoreRows } from "@modules/ui-kit/client/ui/index";
import { useCatalog } from "../useCatalog";
import { CatalogRow } from "./CatalogRow";
import { CatalogEmpty } from "./CatalogEmpty";
import styles from "./CatalogTable.module.css";

const columns = [
  { label: "Producto" },
  { label: "Proveedor" },
  { label: "Stock", isRight: true },
  { label: "Precio de lista", isRight: true },
];

// The products of the page with their supplier, stock and list price (RF-LP-17: the sale price is in
// the side card, with its formula).
export const CatalogTable = (): JSX.Element => {
  const catalog = useCatalog();
  const shown = catalog.shown.value;
  const rowsRef = useMoreRows<HTMLTableSectionElement>({
    rows: shown,
    total: catalog.total.value,
    listKey: catalog.listKey.value,
    onMore: catalog.showMore,
  });
  return (
    <Table
      id="catalog-table"
      class={styles.table}
      columns={columns}
      rowsRef={rowsRef}
      rowCount={catalog.total.value}
      bodyKey={catalog.filterKey.value}
      empty={!shown.length && <CatalogEmpty />}
    >
      {shown.map((product) => (
        <CatalogRow key={product.id} product={product} isOpen={product.id === catalog.openId.value} />
      ))}
    </Table>
  );
};
