// CU-08 CU-11 RF-IN-08 RF-IN-12 RNF-08
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Thumb } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { StockLabel } from "../StockLabel/StockLabel";
import styles from "./WriteOff.module.css";

// Which product and how many there are now.
export const WriteOffProduct = ({ product }: { product: Product }): JSX.Element => (
  <div class={styles.product}>
    <Thumb src={product.photoUrl} size="sm" />
    <span class={styles.grow}>
      <span class={text.row}>{product.name}</span>
      <br />
      <span class={text.quieter}>
        {product.isCounted && "Hay "}
        <StockLabel product={product} />
      </span>
    </span>
  </div>
);
