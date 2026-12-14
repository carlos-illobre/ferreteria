import type { JSX } from "preact";
import { Button, Icon, Thumb } from "@lib/ui/index";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { DeviationPill } from "./DeviationPill";
import { LineMarkup } from "./LineMarkup";
import { photoLabels } from "@domain/ProductPhoto/photoLabels";
import { photoMorph } from "@domain/ProductPhoto/photoMorph";
import { detailMorph } from "@domain/ProductDetail/detailMorph";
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

// Photo, name, stock and markup of a line. The photo enlarges, the button under it updates the
// barcode (RF-VE-10) and the name opens the product's data.
export const LineProduct = ({ line }: LineProductProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  return (
    <>
      <span class={styles.photoCol}>
        <Thumb
          src={product.photoUrl}
          {...photoLabels(product)}
          onClick={(thumb) => photoMorph.open(thumb, () => (sell.photoId.value = product.id))}
        />
        <Button
          variant="plain"
          size="sm"
          isIcon
          class={styles.barcode}
          label="Actualizar el código de barras"
          tip="Actualizar el código de barras"
          onClick={() => (sell.barcodeId.value = product.id)}
        >
          <Icon name="barcode" size="s" />
        </Button>
      </span>
      <span class={styles.nm}>
        <button
          type="button"
          class={styles.name}
          data-tip="Ver los datos del producto"
          onClick={(event) => detailMorph.open(event.currentTarget, () => (sell.detailId.value = product.id))}
        >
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
