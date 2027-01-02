// RF-VE-18, RF-IN-02: «Stock contado: 4 un. → 100 kg», before accepting another unit; nothing of a product never counted, nor when it stays.
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import type { Product } from "@shared/sell/types";
import { type ChosenUnit, unitPatch } from "@shared/sell/unitPatch";
import { unitLabel } from "../StockLabel/unitLabel";
import styles from "./SaleUnitFlow.module.css";

export interface StockChangeProps {
  product: Product;
  to: ChosenUnit;
}

const said = ({ stock, unit }: Pick<Product, "stock" | "unit">): string =>
  `${formatDecimal(stock ?? 0)} ${unitLabel({ unit })}`;

export const StockChange = ({ product, to }: StockChangeProps): JSX.Element | null => {
  const [before, after] = [said(product), said(unitPatch(product, to))];
  if (!product.isCounted || before === after) return null;
  return (
    <p class={styles.note}>
      {"Stock contado: "}
      <b>{`${before} → ${after}`}</b>
    </p>
  );
};
