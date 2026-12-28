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
  return (
    <span class={styles.row}>
      <span class={styles.options} role="radiogroup" aria-label="Ganancia">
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
