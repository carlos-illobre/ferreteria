// CU-06 RF-VE-01
import type { JSX } from "preact";
import { Empty, useViewport } from "@lib/ui/index";
import { useCatalog } from "../useCatalog";
import text from "./catalogText.module.css";
import styles from "./CatalogTable.module.css";

// Nothing matches the search: what to try instead (docs/ux/lineamientos.md «Vacíos»).
export const NoResults = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const query = useCatalog().query.value.trim();
  if (isPhone)
    return (
      <Empty icon="search-x" title="Sin resultados">
        <div class={text.quiet}>Probá con menos palabras.</div>
      </Empty>
    );
  return (
    <div class={styles.wrap}>
      <Empty icon="search-x" title={query ? `No encontramos «${query}»` : "No hay productos con ese filtro"}>
        <div class={text.quiet}>Probá con menos palabras, o con la marca o el código.</div>
      </Empty>
    </div>
  );
};
