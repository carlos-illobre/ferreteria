// CU-06 RF-VE-10 RF-IN-11 RF-US-22
import type { JSX } from "preact";
import { Thumb, useFlash } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { BarcodeButton } from "../BarcodeButton/BarcodeButton";
import { RemoveCodeButton } from "../BarcodeButton/RemoveCodeButton";
import { BarcodeText } from "../BarcodeText/BarcodeText";
import { photoTap } from "../ProductPhoto/photoTap";
import styles from "./ProductHead.module.css";

export interface ProductHeadProps {
  product: Product;
  // Brand, presentation and supplier, or what the screen needs under the name.
  sub: string;
  onPhoto: () => void;
  onBarcode: () => void;
  onRemoveBarcode: (code: string) => void;
}

// The head of a product: its photo with the barcode button under it and, next to the button, the
// current barcode (docs/ux/lineamientos.md). Changing either asks for «Cambiar productos».
export const ProductHead = (props: ProductHeadProps): JSX.Element => {
  const { product, sub, onPhoto, onBarcode, onRemoveBarcode } = props;
  const code = product.barcode;
  // A barcode just read flashes in place (T3).
  const flash = useFlash<HTMLSpanElement>(code);
  return (
    <div class={styles.head}>
      <Thumb src={product.photoUrl} class={styles.photo} {...photoTap(product, onPhoto)} />
      <div class={styles.text}>
        <div class={styles.name}>{product.name}</div>
        <div class={styles.sub}>{sub}</div>
      </div>
      <BarcodeButton product={product} isWide onClick={onBarcode} />
      <span ref={flash} class={styles.code}>
        <BarcodeText code={code} />
        {code !== null && (
          <RemoveCodeButton code={code} productName={product.name} onRemove={() => onRemoveBarcode(code)} />
        )}
      </span>
    </div>
  );
};
