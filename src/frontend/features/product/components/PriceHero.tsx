// CU-07 RF-PR-01 RF-PR-02 RF-PR-03
import type { JSX } from "preact";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Amount, Hero, useFlash } from "@modules/ui-kit/client/ui/index";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { useProductRecord } from "../useProductRecord";

// What the markup says: the one of the last sale is remembered (RF-PR-02).
const markupText = (markup: number | null, last: number | null): string => {
  if (markup === null) return "Nunca se vendió: elegí el porcentaje";
  return `Con ${formatPercent(markup)} de ganancia${markup === last ? " · elegido la última vez" : ""}`;
};

export interface PriceHeroProps {
  // The phone shows the price alone, without «Precio de venta sugerido» over it.
  hasLabel?: boolean;
}

// The suggested sale price, big, and the markup it has; a new price flashes in place.
export const PriceHero = ({ hasLabel = true }: PriceHeroProps): JSX.Element => {
  const record = useProductRecord();
  const { product } = record.file.value;
  const markup = record.markup.value;
  const price = priceFromCost(product, markup, null).unitPrice;
  const flash = useFlash<HTMLSpanElement>(price === null ? null : formatThousands(price));
  return (
    <Hero
      label={hasLabel ? "Precio de venta sugerido" : undefined}
      size="xl"
      numberRef={flash}
      isKept
      note={markupText(markup, product.lastMarkup)}
    >
      {price === null ? <span class={text.quiet}>Elegí el %</span> : <Amount value={price} />}
    </Hero>
  );
};
