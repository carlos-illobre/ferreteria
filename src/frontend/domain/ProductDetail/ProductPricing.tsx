// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { JSX } from "preact";
import { Disclosure } from "@lib/ui/index";
import { PriceFormula, type PriceFormulaProps } from "../PriceFormula/PriceFormula";
import styles from "./ProductDetail.module.css";

export interface ProductPricingProps extends PriceFormulaProps {
  // Folded at the edge of a card (false: on its own, as on the phone's screens).
  isInCard?: boolean;
  label?: string;
  // The summary says «%» instead of the markup chosen (a product's own screen).
  isGeneric?: boolean;
}

const summaryOf = ({ product, markup, isGeneric }: ProductPricingProps): string => {
  const percent = isGeneric || markup === null ? "%" : `${markup} %`;
  return `${product.lastOrderDiscount ? "Lista − desc. + " : "Lista + "}${percent} + IVA`;
};

// «Cómo sale el precio», open: the same formula as in Vender and Productos (RF-PR-04).
export const ProductPricing = (props: ProductPricingProps): JSX.Element => (
  <Disclosure
    class={props.isInCard === false ? "" : styles.inCard}
    isOpen
    summary={
      <>
        {props.label ?? "Cómo sale el precio"}
        <span class={styles.sumVal}>{summaryOf(props)}</span>
      </>
    }
  >
    <PriceFormula {...props} />
  </Disclosure>
);
