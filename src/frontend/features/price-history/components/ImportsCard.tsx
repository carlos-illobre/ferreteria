// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import text from "@lib/theme/text.module.css";
import { Card, CardBody, Help, Tile } from "@lib/ui/index";
import { changeText } from "@shared/lists/changeText";
import type { PriceImport } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import { HistorySupplier } from "./HistorySupplier";
import card from "./importCard.module.css";
import styles from "./ImportsCard.module.css";

const Item = ({ each }: { each: PriceImport }): JSX.Element => {
  const history = useHistory();
  const isOn = each.id === history.openId.value;
  return (
    <button
      type="button"
      class={`${styles.item} ${isOn ? styles.isOn : ""}`}
      aria-pressed={isOn}
      onClick={() => history.pickImport(each.id)}
    >
      <Tile icon="file-spreadsheet" tone="muted" />
      <span class={styles.main}>
        <span class={`${text.row} ${styles.name}`}>{`${each.supplier} · ${each.importedAt}`}</span>
        <span class={text.quieter}>{each.file}</span>
      </span>
      <span class={`${text.quiet} ${text.num}`}>
        {each.averageChange === null ? "primera" : changeText(each.averageChange)}
      </span>
    </button>
  );
};

// Each import of the supplier chosen, newest first (P-12b).
export const ImportsCard = (): JSX.Element => {
  const history = useHistory();
  const help = (
    <Help title="El historial">
      Cada lista nueva reemplaza a la anterior, pero los precios viejos quedan guardados. Elegí una
      importación para ver qué cambió respecto de la anterior del mismo proveedor.
    </Help>
  );
  return (
    <Card title="Importaciones" help={help} isFill isPop class={card.card}>
      <CardBody gap="none" class={styles.flushTop}>
        <HistorySupplier />
      </CardBody>
      <CardBody gap="none" class={`${styles.flushTop} ${styles.imps}`}>
        {history.shown.value.map((each) => (
          <Item key={each.id} each={each} />
        ))}
      </CardBody>
    </Card>
  );
};
