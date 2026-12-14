// CU-06 RF-VE-10 RF-IN-11
import type { JSX } from "preact";
import { Button, Icon, Thumb, useFlash } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { BarcodeText } from "../BarcodeText/BarcodeText";
import { photoLabels } from "../ProductPhoto/photoLabels";
import styles from "./ProductHead.module.css";

export interface ProductHeadProps {
  product: Product;
  // Brand, presentation and supplier, or what the screen needs under the name.
  sub: string;
  onPhoto: (thumb: HTMLElement) => void;
  onBarcode: () => void;
}

// The head of a product: its photo with the barcode button under it and, next to the button, the
// current barcode (docs/ux/lineamientos.md; docs/ux/maqueta/fb.js FB.codeHead).
export const ProductHead = ({ product, sub, onPhoto, onBarcode }: ProductHeadProps): JSX.Element => {
  // A barcode just read flashes in place (T3: added to the mockup's motion).
  const flash = useFlash<HTMLSpanElement>(product.barcode);
  return (
    <div class={styles.head}>
      <Thumb src={product.photoUrl} class={styles.photo} {...photoLabels(product)} onClick={onPhoto} />
      <div class={styles.text}>
        <div class={styles.name} data-product-name>
          {product.name}
        </div>
        <div class={styles.sub}>{sub}</div>
      </div>
      <Button
        variant="soft"
        size="sm"
        isIcon
        class={styles.barcode}
        label="Actualizar el código de barras"
        tip="Actualizar el código de barras"
        onClick={onBarcode}
      >
        <Icon name="barcode" size="s" />
      </Button>
      <span ref={flash} class={styles.code}>
        <BarcodeText code={product.barcode} />
      </span>
    </div>
  );
};
