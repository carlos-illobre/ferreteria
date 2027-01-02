// RF-VE-18 RF-PR-04: «÷ 25 kg», from what the list says to the unit it is sold by; nothing when it is sold as the list says.
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { StepRow } from "@modules/ui-kit/client/ui/index";
import type { PriceFacts } from "@shared/sell/types";

export const ContentStep = ({ product }: { product: PriceFacts }): JSX.Element | null =>
  product.content === undefined ? null : (
    <StepRow
      label={`÷ ${formatDecimal(product.content)} ${product.unit ?? ""}`}
      amount={formatMoney(product.listPrice)}
    />
  );
