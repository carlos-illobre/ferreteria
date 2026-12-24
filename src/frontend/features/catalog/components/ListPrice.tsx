// CU-06 RF-LP-17
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { Product } from "@shared/sell/types";
import styles from "./CatalogTable.module.css";

export interface ListPriceProps {
  product: Product;
}

// RF-LP-17: the supplier's list price, saying whether it includes VAT (to put orders together and to
// check the sale price by hand).
export const ListPrice = ({ product }: ListPriceProps): JSX.Element => (
  <span class={styles.listPrice}>
    <span class={text.num}>{formatMoney(Math.round(product.listPrice))}</span>
    <small class={text.quieter}>{product.listIncludesVat ? "con IVA" : "sin IVA"}</small>
  </span>
);
