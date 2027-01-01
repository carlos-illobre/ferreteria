// CU-09 RF-PR-02 RF-PR-03 RF-TE-41 RF-TE-42: the markup of a product never sold is asked for with every option in sight, where
// the arrows' mark starts, as the line comes or as it is asked for («Cobrar»): drawn again.
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { OtherMarkup } from "@domain/MarkupPicker/OtherMarkup";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./LineMarkupOptions.module.css";

export interface LineMarkupOptionsProps {
  line: SaleLine;
}

export const LineMarkupOptions = ({ line }: LineMarkupOptionsProps): JSX.Element => {
  const sell = useSell();
  const { markups } = sell.data.settings;
  const pick = (markup: number): void => sell.setMarkup(line, markup);
  return (
    <span
      key={sell.priceAsks.value}
      class={styles.options}
      role="radiogroup"
      aria-label="Ganancia"
      data-mark-start=""
    >
      <span class={styles.label} aria-hidden="true">
        Ganancia
      </span>
      {markups.map((markup) => (
        <button
          key={markup}
          type="button"
          role="radio"
          aria-checked={false}
          data-more={`Ganancia ${formatPercent(markup)}`}
          onClick={() => pick(markup)}
        >
          {formatPercent(markup, { isTight: true })}
        </button>
      ))}
      <OtherMarkup markups={markups} value={null} onChange={pick} />
    </span>
  );
};
