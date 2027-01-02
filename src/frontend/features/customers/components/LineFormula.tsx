// CU-14 RF-CC-04 RF-PR-04
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { StepList, StepRow } from "@modules/ui-kit/client/ui/index";
import { ContentStep } from "@domain/PriceFormula/ContentStep";
import { VatStep } from "@domain/PriceFormula/VatStep";
import { accountLinePrice } from "@shared/customers/accountLinePrice";
import type { AccountLine, AccountProduct } from "@shared/customers/types";
import { listedPriceOf } from "@shared/sell/listedPriceOf";
import { priceFactsFor } from "@shared/sell/priceFactsFor";
import { soldUnitOf } from "@shared/sell/soldUnitOf";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { quantityText } from "../accountText";

export interface LineFormulaProps {
  line: AccountLine;
  product: AccountProduct;
  class?: string | undefined;
}

// «− 10 %»; an invoice's price over the list, kept as the cost, reads «+ 5 %» (RF-AN-02).
const signed = (percent: number): string => `${percent < 0 ? "−" : "+"} ${formatPercent(Math.abs(percent))}`;

// Sold at today's list: the list, the supplier's discount (the one of the sale, or the product's own), the markup of the sale and the VAT (the same steps as in Vender).
const ListSteps = ({ line, product: now }: LineFormulaProps): JSX.Element => {
  // Per unit of when it was sold (RF-VE-18).
  const product = { ...priceFactsFor(line, now), unit: soldUnitOf(line, now) };
  const price = priceFromCost(product, line.markup, line.discount);
  return (
    <>
      <StepRow label={`Lista ${product.supplier} de hoy`} amount={formatMoney(listedPriceOf(product))} />
      <ContentStep product={product} />
      {price.discount !== 0 && (
        <StepRow
          label={`${signed(-price.discount)} ${line.discount === null ? "del último pedido" : "(el de la venta)"}`}
          amount={formatMoney(price.base)}
        />
      )}
      <StepRow
        label={`+ ${formatPercent(line.markup)} (el de la venta)`}
        amount={formatMoney(price.withMarkup ?? 0)}
      />
      <VatStep product={product} price={price.unitPrice} />
    </>
  );
};

// In hundredths of a percent; never «-0».
const shownRise = ({ costRise }: AccountLine): number => (Math.round(costRise * 100) || 0) / 100;

// Sold at a manual price: that price, plus what the cost rose since.
const ManualSteps = ({ line, product }: LineFormulaProps): JSX.Element => (
  <>
    <StepRow label={`Precio a mano el ${line.date}`} amount={formatMoney(line.manualPrice ?? 0)} />
    <StepRow
      label={`+ ${formatPercent(shownRise(line))} que subió el costo de ${product.supplier} desde entonces`}
      amount={formatMoney(accountLinePrice(line, product))}
    />
  </>
);

// RF-CC-04: how a line's debt comes out at today's price, shown to whoever charges it.
export const LineFormula = (props: LineFormulaProps): JSX.Element => (
  <StepList class={props.class}>
    {props.line.manualPrice === null ? <ListSteps {...props} /> : <ManualSteps {...props} />}
    <StepRow
      label={`× ${quantityText(props.line, props.product)}`}
      amount={formatMoney(accountLinePrice(props.line, props.product) * props.line.quantity)}
      isTotal
    />
  </StepList>
);
