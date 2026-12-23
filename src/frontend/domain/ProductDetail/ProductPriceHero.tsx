// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { ComponentChildren, JSX } from "preact";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { Amount, useFlash } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { StockLabel } from "../StockLabel/StockLabel";
import styles from "./ProductDetail.module.css";

export interface ProductPriceHeroProps {
  product: Product;
  // null until a markup is chosen (RF-PR-03).
  price: number | null;
  // The «?» after «Precio de venta» (how the price comes out).
  help?: ComponentChildren;
}

// The sale price, big and always in sight (the eye does not hide it), and the stock.
export const ProductPriceHero = ({ product, price, help }: ProductPriceHeroProps): JSX.Element => {
  const flash = useFlash<HTMLSpanElement>(price === null ? null : formatThousands(price));
  return (
    <div class={styles.price}>
      <div class={styles.hero}>
        <span class={styles.label}>
          Precio de venta
          {help}
        </span>
        <span ref={flash} class={styles.heroN} data-keep>
          {price === null ? <span class={styles.quiet}>Elegí el %</span> : <Amount value={price} />}
        </span>
      </div>
      <div class={`${styles.hero} ${styles.right}`}>
        <span class={styles.label}>Stock</span>
        <span class={styles.number}>
          <StockLabel product={product} />
        </span>
      </div>
    </div>
  );
};
