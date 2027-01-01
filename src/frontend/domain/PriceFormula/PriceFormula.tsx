// RF-PR-04: how the unit price comes out, step by step, with the origin of the base; the same in
// Vender, Productos and Producto. Below, the supplier's suggested price (RF-PR-09) and the last manual one.
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Button, Icon, StepList } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { FormulaNotes } from "./FormulaNotes";
import { FormulaSteps } from "./FormulaSteps";
import styles from "./PriceFormula.module.css";

export interface PriceFormulaProps {
  product: Product;
  markup: number | null;
  // The discount applied to a product without orders; null when it is not applied.
  lineDiscount: number | null;
  // The last order's discount of the supplier, offered with one tap (RF-PR-08); omit to not offer it.
  suggestedDiscount?: number | undefined;
  onDiscount?: (isOn: boolean) => void;
  // Without the supplier's suggested price and the last manual one under it (a screen that shows them apart).
  hasNotes?: boolean;
}

const offerOf = ({ product, suggestedDiscount, lineDiscount }: PriceFormulaProps): number =>
  !product.lastOrderDiscount && suggestedDiscount && lineDiscount === null ? suggestedDiscount : 0;

export const PriceFormula = (props: PriceFormulaProps): JSX.Element => {
  const { product } = props;
  const offer = offerOf(props);
  return (
    <>
      {offer > 0 && (
        <Button variant="soft" size="sm" class={styles.apply} onClick={() => props.onDiscount?.(true)}>
          <Icon name="badge-percent" size="s" />
          {`Aplicar − ${formatPercent(offer)} del último pedido a ${product.supplier}`}
        </Button>
      )}
      <StepList>
        <FormulaSteps {...props} />
      </StepList>
      {props.hasNotes !== false && <FormulaNotes product={product} />}
    </>
  );
};
