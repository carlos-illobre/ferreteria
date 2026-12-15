// CU-04 RF-LP-07
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import { useNavigate } from "@lib/motion/useNavigate";
import { Card, Help, Tile } from "@lib/ui/index";
import { changeText } from "@shared/lists/changeText";
import type { PriceImport } from "@shared/lists/types";
import { useLists } from "../useLists";
import text from "./listsText.module.css";
import styles from "./PastImports.module.css";

// Opens it in Historial de precios: the tapped import flies to its place in that list (T5: added to
// the mockup's motion).
const useOpenImport = (): ((past: PriceImport, from: Element) => void) => {
  const navigate = useNavigate();
  return (past, from) =>
    navigate(`/price-history?imp=${past.id}`, {
      from: () => from,
      to: () => document.querySelector("[data-import-open]"),
    });
};

const Item = ({ past }: { past: PriceImport }): JSX.Element => {
  const open = useOpenImport();
  return (
    <button type="button" class={styles.item} onClick={(event) => open(past, event.currentTarget)}>
      <Tile icon="history" tone="muted" />
      <span class={styles.main}>
        <span class={`${text.row} ${styles.name}`}>{`${past.supplier} · ${past.importedAt}`}</span>
        <span class={text.quieter}>{past.file}</span>
      </span>
      <span class={`${text.quiet} ${text.num}`}>
        {`${formatThousands(past.productCount)} productos · ${changeText(past.averageChange ?? 0)}`}
      </span>
    </button>
  );
};

// Each new list replaces the previous one, but the old prices are kept (RF-LP-07).
export const PastImports = (): JSX.Element => {
  const past = useLists().data.pastImports;
  const isFirst = useLists().side.value === "first";
  const shown = isFirst ? [] : past;
  return (
    <Card
      class={styles.hist}
      title="Importaciones anteriores"
      help={
        <Help title="El historial">
          Cada lista nueva reemplaza a la anterior, pero los precios viejos quedan guardados: así se ve cuánto
          subió cada producto.
        </Help>
      }
    >
      <div class={styles.body}>
        {shown.map((each) => (
          <Item key={each.id} past={each} />
        ))}
        {!shown.length && <span class={text.quiet}>Todavía no hay importaciones.</span>}
      </div>
    </Card>
  );
};
