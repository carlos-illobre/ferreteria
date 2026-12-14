import type { JSX } from "preact";
import { Button, Icon, Thumb } from "@lib/ui/index";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { DeviationPill } from "./DeviationPill";
import { LineMarkup } from "./LineMarkup";
import { photoLabels } from "./photoLabels";
import text from "./sellText.module.css";
import styles from "./LineProduct.module.css";

export interface LineProductProps {
  line: SaleLine;
}

// RF-PR-03: a product never sold has no markup yet; until there is one it cannot be charged.
const MarkupOrManual = ({ line }: LineProductProps): JSX.Element => {
  if (line.manualPrice !== null) return <span class={text.quieter}>Precio a mano</span>;
  return (
    <>
      {line.markup === null && (
        <span class={styles.hint}>
          Nunca se vendió: elegí la ganancia, o tocá el lápiz para poner el precio a mano
        </span>
      )}
      <LineMarkup line={line} />
    </>
  );
};

// Photo, name, stock and markup of a line. Photo, barcode and product data open in T3
// (docs/plan/construccion-frontend.md): their buttons are here and do nothing yet.
export const LineProduct = ({ line }: LineProductProps): JSX.Element => {
  const product = useSell().productOf(line);
  return (
    <>
      <span class={styles.photoCol}>
        <Thumb src={product.photoUrl} {...photoLabels(product)} onClick={() => undefined} />
        <Button
          variant="plain"
          size="sm"
          isIcon
          class={styles.barcode}
          label="Actualizar el código de barras"
          tip="Actualizar el código de barras"
        >
          <Icon name="barcode" size="s" />
        </Button>
      </span>
      <span class={styles.nm}>
        <button type="button" class={styles.name} data-tip="Ver los datos del producto">
          {product.name}
        </button>
        <span class={text.quieter}>
          <StockLabel product={product} /> <DeviationPill line={line} hasDot class={styles.pill} />
        </span>
        <MarkupOrManual line={line} />
      </span>
    </>
  );
};
