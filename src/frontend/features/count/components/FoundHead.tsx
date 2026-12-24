// CU-11 RF-IN-11
import type { ComponentChildren, JSX } from "preact";
import { Thumb } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { photoTap } from "@domain/ProductPhoto/photoTap";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import styles from "./Found.module.css";

export interface FoundHeadProps {
  product: Product;
  // On the right: its state (computer) or another search (phone).
  end: ComponentChildren;
}

// The product being counted: its photo (tap: see it or take one), name, brand and presentation.
export const FoundHead = ({ product, end }: FoundHeadProps): JSX.Element => {
  const count = useCount();
  return (
    <div class={styles.head}>
      <Thumb
        src={product.photoUrl}
        class={styles.thumb}
        {...photoTap(product, () => (count.photoId.value = product.id))}
      />
      <div class={text.grow}>
        <div class={text.row}>{product.name}</div>
        <div class={text.quiet}>{`${product.brand} · ${product.presentation}`}</div>
      </div>
      {end}
    </div>
  );
};
