// CU-06 RF-VE-10 RF-IN-11 RF-US-22
import type { JSX } from "preact";
import { Button, Icon, Thumb, useFlash } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { canDo } from "../Access/canDo";
import { BarcodeText } from "../BarcodeText/BarcodeText";
import { photoTap } from "../ProductPhoto/photoTap";
import styles from "./ProductHead.module.css";

export interface ProductHeadProps {
  product: Product;
  // Brand, presentation and supplier, or what the screen needs under the name.
  sub: string;
  onPhoto: () => void;
  onBarcode: () => void;
}

// The head of a product: its photo with the barcode button under it and, next to the button, the
// current barcode (docs/ux/lineamientos.md). Changing either asks for «Cambiar productos».
export const ProductHead = ({ product, sub, onPhoto, onBarcode }: ProductHeadProps): JSX.Element => {
  // A barcode just read flashes in place (T3).
  const flash = useFlash<HTMLSpanElement>(product.barcode);
  return (
    <div class={styles.head}>
      <Thumb src={product.photoUrl} class={styles.photo} {...photoTap(product, onPhoto)} />
      <div class={styles.text}>
        <div class={styles.name}>{product.name}</div>
        <div class={styles.sub}>{sub}</div>
      </div>
      {canDo("products.edit") && (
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
      )}
      <span ref={flash} class={styles.code}>
        <BarcodeText code={product.barcode} />
      </span>
    </div>
  );
};
