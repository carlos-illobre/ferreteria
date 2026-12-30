// CU-09 RF-US-22
// Photo, name, stock and markup of a line. The photo enlarges, the button under it updates the
// barcode (RF-VE-10) and the name opens the product's data.
import type { JSX } from "preact";
import { Button, Thumb } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { StockLabel } from "@domain/StockLabel/StockLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { DeviationPill } from "./DeviationPill";
import { LineMarkup } from "./LineMarkup";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import text from "@modules/ui-kit/client/theme/text.module.css";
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
          Nunca se vendió: elegí la ganancia (← → y Enter), o tocá el lápiz para poner el precio a mano
        </span>
      )}
      <LineMarkup line={line} />
    </>
  );
};

// The photo enlarges, or invites to take the first one; also in «Otras cosas» (RF-TE-19).
const Photo = ({ line }: LineProductProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  const tap = photoTap(product, () => (sell.photoId.value = product.id));
  return <Thumb src={product.photoUrl} {...tap} data-more={tap.tip} />;
};

export const LineProduct = ({ line }: LineProductProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  return (
    <>
      <span class={styles.photoCol}>
        <Photo line={line} />
        {canDo("products.edit") && (
          <Button
            variant="plain"
            size="sm"
            isIcon
            class={styles.barcode}
            label="Actualizar el código de barras"
            tip="Actualizar el código de barras"
            icon="barcode"
            data-more
            onClick={() => (sell.barcodeId.value = product.id)}
          />
        )}
      </span>
      <span class={styles.nm}>
        <button
          type="button"
          class={styles.name}
          data-mark-main
          data-tip="Ver los datos del producto"
          onClick={() => (sell.detailId.value = product.id)}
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
