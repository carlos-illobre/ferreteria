// CU-09
// The markup of the line, right under its name (RF-PR-02); it is remembered for the product.
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./LineMarkup.module.css";

export interface LineMarkupProps {
  line: SaleLine;
}

export const LineMarkup = ({ line }: LineMarkupProps): JSX.Element => {
  const sell = useSell();
  const isMissing = line.markup === null;
  // RF-TE-41, RF-TE-42: without a price, the arrows' mark starts here, as it comes or as it is asked for: drawn again.
  return (
    <span class={styles.row}>
      <span
        key={sell.priceAsks.value}
        class={styles.options}
        role="radiogroup"
        aria-label="Ganancia"
        data-mark-start={isMissing ? "" : undefined}
      >
        <span class={styles.label} aria-hidden="true">
          Ganancia
        </span>
        {sell.data.settings.markups.map((markup) => (
          <button
            key={markup}
            type="button"
            role="radio"
            aria-checked={markup === line.markup}
            data-more={`Ganancia ${formatPercent(markup)}`}
            class={markup === line.markup ? styles.isOn : ""}
            onClick={() => sell.setMarkup(line, markup)}
          >
            {formatPercent(markup, { isTight: true })}
          </button>
        ))}
      </span>
    </span>
  );
};
