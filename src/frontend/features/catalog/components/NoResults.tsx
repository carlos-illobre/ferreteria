// CU-06 RF-VE-01
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Empty, useViewport } from "@modules/ui-kit/client/ui/index";
import { useCatalog } from "../useCatalog";

// Nothing matches the search: what to try instead (docs/ux/lineamientos.md «Vacíos»). Fewer words only
// when something was typed; otherwise it was the filters.
export const NoResults = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const query = useCatalog().query.value.trim();
  const hint = query
    ? isPhone
      ? "Probá con menos palabras."
      : "Probá con menos palabras, o con la marca o el código."
    : "Probá con otro proveedor u otro filtro de stock.";
  return (
    <Empty
      icon="search-x"
      title={
        isPhone ? "Sin resultados" : query ? `No encontramos «${query}»` : "No hay productos con ese filtro"
      }
    >
      <div class={text.quiet}>{hint}</div>
    </Empty>
  );
};
