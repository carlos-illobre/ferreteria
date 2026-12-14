// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { JSX } from "preact";
import { Disclosure } from "@lib/ui/index";
import { PriceFormula, type PriceFormulaProps } from "../PriceFormula/PriceFormula";
import styles from "./ProductDetail.module.css";

const summaryOf = ({ product, markup }: PriceFormulaProps): string =>
  `${product.lastOrderDiscount ? "Lista − desc. + " : "Lista + "}${markup === null ? "%" : `${markup} %`} + IVA`;

// «Cómo sale el precio», open: the same formula as in Vender and Productos (RF-PR-04).
export const ProductPricing = (props: PriceFormulaProps): JSX.Element => (
  <Disclosure
    class={styles.inCard}
    isOpen
    summary={
      <>
        Cómo sale el precio<span class={styles.sumVal}>{summaryOf(props)}</span>
      </>
    }
  >
    <PriceFormula {...props} />
  </Disclosure>
);
