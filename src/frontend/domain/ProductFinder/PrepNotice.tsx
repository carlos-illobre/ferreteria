// RF-LP-19
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Meter, Tile } from "@modules/ui-kit/client/ui/index";
import type { CatalogPrep } from "./catalogPrep";
import styles from "./PrepNotice.module.css";

export interface PrepNoticeProps {
  prep: CatalogPrep;
  // What was typed: it is searched as soon as the products are ready.
  query: string;
}

// Productos shows it before anything is typed: then there is nothing to announce.
const noteOf = ({ prep, query }: PrepNoticeProps): string | null => {
  if (prep.isStopped) return "Se cortó la conexión. Sigue sola cuando vuelva.";
  return query.trim() ? `Apenas estén, busco «${query.trim()}».` : null;
};

// In place of the results while the products arrive for the first time.
export const PrepNotice = (props: PrepNoticeProps): JSX.Element => (
  <div class={`${styles.prep} ${props.prep.isStopped ? styles.isStopped : ""}`} role="status">
    <Tile icon="package" tone={props.prep.isStopped ? "urgent" : "brand"} class={styles.tile} />
    <span class={styles.text}>
      <span class={styles.title}>
        Preparando los productos…
        <b class={styles.percent}>{formatPercent(Math.floor(props.prep.percent))}</b>
      </span>
      <Meter value={props.prep.percent} tone="brand" class={styles.meter} label="Avance" />
      {noteOf(props) && <span class={styles.note}>{noteOf(props)}</span>}
    </span>
  </div>
);
