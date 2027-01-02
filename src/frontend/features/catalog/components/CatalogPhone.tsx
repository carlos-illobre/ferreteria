// CU-06 RF-VE-01 RF-VE-19 RF-IN-14 RF-LP-08
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { ActionBar, List, Segmented, Stack, useMoreRows } from "@modules/ui-kit/client/ui/index";
import { ScanButton } from "@domain/BarcodeScanner/ScanButton";
import { VoiceField } from "@domain/Voice/VoiceField";
import { stockFilters } from "../stockFilters";
import { useCatalog } from "../useCatalog";
import { CatalogSupplier } from "./CatalogTools";
import { CatalogEmpty } from "./CatalogEmpty";
import { PhoneItem } from "./PhoneItem";
import { ProductPage } from "./ProductPage";
import styles from "./CatalogPhone.module.css";

// Scan and search at hand, in the bar above the bottom one.
const SearchBar = (): JSX.Element => {
  const catalog = useCatalog();
  return (
    <ActionBar>
      <ScanButton onScan={() => (catalog.isScanning.value = true)} />
      <VoiceField
        class={text.grow}
        value={catalog.query.value}
        placeholder="Buscá un producto"
        onInput={(query) => (catalog.query.value = query)}
        finds={catalog.finds}
      />
    </ActionBar>
  );
};

const Products = (): JSX.Element => {
  const catalog = useCatalog();
  const shown = catalog.shown.value;
  const rowsRef = useMoreRows<HTMLDivElement>({
    rows: shown,
    total: catalog.total.value,
    listKey: catalog.listKey.value,
    onMore: catalog.showMore,
  });
  if (!shown.length) return <CatalogEmpty />;
  return (
    <List key={catalog.filterKey.value} rowsRef={rowsRef}>
      {shown.map((product) => (
        <PhoneItem key={product.id} product={product} />
      ))}
    </List>
  );
};

// The phone: the same as the computer in one column; a product opens in its own page.
export const CatalogPhone = (): JSX.Element => {
  const catalog = useCatalog();
  return (
    <Stack>
      <Segmented
        class={styles.filters}
        label="Stock"
        options={stockFilters}
        value={catalog.stock.value}
        onChange={catalog.pickStock}
      />
      <CatalogSupplier class={styles.supplier} />
      <Products />
      <SearchBar />
      <ProductPage />
    </Stack>
  );
};
