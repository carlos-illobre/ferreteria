// CU-06 RF-VE-01 RF-IN-14 RF-LP-08
import type { JSX } from "preact";
import { ActionBar, SearchField, Segmented } from "@lib/ui/index";
import { ScanButton } from "@domain/BarcodeScanner/ScanButton";
import { SupplierButton } from "@domain/SupplierPicker/SupplierButton";
import { refilter } from "../createCatalog";
import { stockFilters } from "../stockFilters";
import { useCatalog } from "../useCatalog";
import { NoResults } from "./NoResults";
import { PhoneItem } from "./PhoneItem";
import { ProductPage } from "./ProductPage";
import styles from "./CatalogPhone.module.css";

// Scan and search at hand, in the bar above the bottom one (docs/ux/maqueta phone/catalog).
const SearchBar = (): JSX.Element => {
  const catalog = useCatalog();
  return (
    <ActionBar>
      <ScanButton onScan={() => (catalog.isScanning.value = true)} />
      <SearchField
        class={styles.grow}
        value={catalog.query.value}
        placeholder="Buscá un producto"
        onInput={(query) => refilter(() => (catalog.query.value = query))}
      />
    </ActionBar>
  );
};

const List = (): JSX.Element => {
  const shown = useCatalog().shown.value;
  if (!shown.length) return <NoResults />;
  return (
    <div class={styles.list}>
      {shown.map((product) => (
        <PhoneItem key={product.id} product={product} />
      ))}
    </div>
  );
};

// The phone: the same as the computer in one column; a product opens in its own page.
export const CatalogPhone = (): JSX.Element => {
  const catalog = useCatalog();
  return (
    <div class={styles.stack}>
      <Segmented
        class={styles.filters}
        label="Stock"
        options={stockFilters}
        value={catalog.stock.value}
        onChange={catalog.pickStock}
      />
      <SupplierButton
        supplier={catalog.supplier.value}
        allLabel="Todos los proveedores"
        class={styles.supplier}
        onOpen={(anchor) => (catalog.supplierAnchor.value = anchor)}
      />
      <List />
      <SearchBar />
      <ProductPage />
    </div>
  );
};
