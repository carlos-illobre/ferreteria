// RF-PR-15: the VAT in the formula, in the same words on every screen: added at the end or, when the list brings it inside,
// nothing to add.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { StepRow } from "@modules/ui-kit/client/ui/index";
import type { PriceFacts } from "@shared/sell/types";

export interface VatStepProps {
  product: Pick<PriceFacts, "listIncludesVat" | "vatRate">;
  // The unit price; null without a markup.
  price: number | null;
}

export const VatStep = ({ product, price }: VatStepProps): JSX.Element => {
  const rate = formatPercent(product.vatRate);
  if (product.listIncludesVat)
    return <StepRow label={`IVA ya incluido en la lista (${rate})`} amount={`+ ${formatMoney(0)}`} />;
  return <StepRow label={`+ IVA ${rate}`} amount={price === null ? "—" : formatMoney(price)} />;
};
