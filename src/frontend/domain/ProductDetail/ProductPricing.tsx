// CU-06 CU-07 RF-PR-02 RF-PR-04 RF-PR-05 RF-LP-13
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Disclosure } from "@modules/ui-kit/client/ui/index";
import { PriceFormula, type PriceFormulaProps } from "../PriceFormula/PriceFormula";

export interface ProductPricingProps extends PriceFormulaProps {
  // Folded at the edge of a card (false: on its own, as on the phone's screens).
  isInCard?: boolean;
  label?: string;
  // The summary says «%» instead of the markup chosen (a product's own screen).
  isGeneric?: boolean;
}

const percentOf = ({ markup, isGeneric }: ProductPricingProps): string =>
  isGeneric || markup === null ? "%" : `${markup} %`;

const summaryOf = (props: ProductPricingProps): string => {
  const { product } = props;
  const percent = percentOf(props);
  const list = product.listIncludesVat ? "Lista con IVA" : "Lista";
  const discount = product.lastOrderDiscount ? " − desc." : "";
  const content = product.content === undefined ? "" : ` ÷ ${formatDecimal(product.content)} ${product.unit}`;
  return `${list}${content}${discount} + ${percent}${product.listIncludesVat ? "" : " + IVA"}`;
};

// «Cómo sale el precio», open: the same formula as in Vender and Productos (RF-PR-04).
export const ProductPricing = (props: ProductPricingProps): JSX.Element => (
  <Disclosure
    summary={props.label ?? "Cómo sale el precio"}
    value={summaryOf(props)}
    isInCard={props.isInCard !== false}
    isOpen
  >
    <PriceFormula {...props} />
  </Disclosure>
);
