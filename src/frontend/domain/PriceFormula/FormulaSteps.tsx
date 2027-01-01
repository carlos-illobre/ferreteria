// List − discount, + markup, + VAT at the end when the list does not include it, and the unit price.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { StepRow } from "@modules/ui-kit/client/ui/index";
import { chainText } from "@shared/orders/chainText";
import { chainE2 } from "@shared/orders/discountChain";
import type { Product } from "@shared/sell/types";
import { priceFromCost, type PriceBreakdown } from "@shared/sell/priceFromCost";
import type { PriceFormulaProps } from "./PriceFormula";
import styles from "./PriceFormula.module.css";

const money = (value: number | null): string => (value === null ? "—" : formatMoney(value));

// RF-CO-05: «(10+5+3)», while they are the ones of that discount.
const chainNote = ({ lastOrderChain = [], lastOrderDiscount }: Product): string =>
  lastOrderChain.length && chainE2(lastOrderChain) / 100 === lastOrderDiscount
    ? ` (${chainText(lastOrderChain)})`
    : "";

// The discount step: the last order's, or the suggested one with «Quitar».
const DiscountStep = ({ product, lineDiscount, onDiscount }: PriceFormulaProps): JSX.Element | null => {
  const { base, discount } = priceFromCost(
    product,
    null,
    product.lastOrderDiscount ? null : (lineDiscount ?? 0),
  );
  if (product.lastOrderDiscount)
    return (
      <StepRow
        label={`− ${formatPercent(discount)} del último pedido${chainNote(product)}`}
        amount={money(base)}
      />
    );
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
          {`− ${formatPercent(discount)} sugerido `}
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
  isVatIn,
}: {
  markup: number | null;
  price: PriceBreakdown;
  isVatIn: boolean;
}): JSX.Element =>
  markup === null ? (
    <StepRow label="+ % de ganancia" amount={<span class={styles.choose}>Elegilo</span>} />
  ) : (
    <StepRow
      label={`+ ${formatPercent(markup)}`}
      amount={money(isVatIn ? price.unitPrice : price.withMarkup)}
    />
  );

export const FormulaSteps = (props: PriceFormulaProps): JSX.Element => {
  const { product, markup, lineDiscount } = props;
  const price = priceFromCost(product, markup, product.lastOrderDiscount ? null : (lineDiscount ?? 0));
  const isVatIn = product.listIncludesVat;
  return (
    <>
      <StepRow
        label={`Lista ${product.supplier}${price.discount ? "" : " vigente"}`}
        amount={money(product.listPrice)}
      />
      <DiscountStep {...props} />
      <MarkupStep markup={markup} price={price} isVatIn={isVatIn} />
      {!isVatIn && <StepRow label={`+ IVA ${product.vatRate} %`} amount={money(price.unitPrice)} />}
      <StepRow label="Por unidad" amount={money(price.unitPrice)} isTotal isPublic />
    </>
  );
};
