// CU-06 RF-VE-01
import type { JSX } from "preact";
import { useCatalog } from "../useCatalog";
import { CatalogSide } from "./CatalogSide";
import { CatalogTable } from "./CatalogTable";
import { CatalogTools } from "./CatalogTools";
import { NoResults } from "./NoResults";
import { SearchRow } from "./SearchRow";
import styles from "./CatalogDesktop.module.css";

// The products on the left; on the right, the one chosen with its price explained, always in sight.
export const CatalogDesktop = (): JSX.Element => (
  <div class={styles.cat}>
    <div class={styles.left}>
      <SearchRow />
      <CatalogTools />
      {useCatalog().shown.value.length ? <CatalogTable /> : <NoResults />}
    </div>
    <CatalogSide />
  </div>
);
