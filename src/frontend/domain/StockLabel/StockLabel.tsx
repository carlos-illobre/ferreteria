// The stock as the screens say it: «Sin contar» (not counted yet), «Sin stock» or «85,5 m» (RF-VE-02).
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { unitLabel } from "./unitLabel";
import styles from "./StockLabel.module.css";

export interface StockLabelProps {
  product: Product;
}

export const StockLabel = ({ product }: StockLabelProps): JSX.Element => {
  if (!product.isCounted || product.stock === null) return <span class={styles.unknown}>Sin contar</span>;
  if (product.stock <= 0) return <Pill tone="error">Sin stock</Pill>;
  return <span class={styles.num}>{`${formatDecimal(product.stock)} ${unitLabel(product)}`}</span>;
};
