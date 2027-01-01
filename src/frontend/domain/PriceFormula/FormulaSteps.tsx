// List − discount, + markup, the VAT at the end (VatStep) and the unit price.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { StepRow } from "@modules/ui-kit/client/ui/index";
import { priceFromCost, type PriceBreakdown } from "@shared/sell/priceFromCost";
import type { PriceFormulaProps } from "./PriceFormula";
import { VatStep } from "./VatStep";
import styles from "./PriceFormula.module.css";

const money = (value: number | null): string => (value === null ? "—" : formatMoney(value));

// The discount step: the last order's, or the suggested one with «Quitar».
const DiscountStep = ({ product, lineDiscount, onDiscount }: PriceFormulaProps): JSX.Element | null => {
  const { base, discount } = priceFromCost(
    product,
    null,
    product.lastOrderDiscount ? null : (lineDiscount ?? 0),
  );
  if (product.lastOrderDiscount)
    return <StepRow label={`− ${discount} % del último pedido`} amount={money(base)} />;
  if (!lineDiscount) return null;
  const remove = (
    <button type="button" class={styles.link} onClick={() => onDiscount?.(false)}>
      Quitar
    </button>
  );
  return (
    <StepRow
      label={
        <>
          {`− ${discount} % sugerido `}
          {remove}
        </>
      }
      amount={money(base)}
    />
  );
};

// RF-PR-03: without a markup the step asks for it.
const MarkupStep = ({
  markup,
  price,
}: {
  markup: number | null;
  price: PriceBreakdown;
}): JSX.Element =>
  markup === null ? (
    <StepRow label="+ % de ganancia" amount={<span class={styles.choose}>Elegilo</span>} />
  ) : (
    <StepRow label={`+ ${formatPercent(markup)}`} amount={money(price.withMarkup)} />
  );

export const FormulaSteps = (props: PriceFormulaProps): JSX.Element => {
  const { product, markup, lineDiscount } = props;
  const price = priceFromCost(product, markup, product.lastOrderDiscount ? null : (lineDiscount ?? 0));
  return (
    <>
      <StepRow
        label={`Lista ${product.supplier}${price.discount ? "" : " vigente"}`}
        amount={money(product.listPrice)}
      />
      <DiscountStep {...props} />
      <MarkupStep markup={markup} price={price} />
      <VatStep product={product} price={price.unitPrice} />
      <StepRow label="Por unidad" amount={money(price.unitPrice)} isTotal isPublic />
    </>
  );
};
