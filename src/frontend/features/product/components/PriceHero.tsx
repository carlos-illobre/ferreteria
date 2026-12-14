// CU-07 RF-PR-01 RF-PR-02 RF-PR-03
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import { Amount, useFlash } from "@lib/ui/index";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { useProduct } from "../useProduct";
import styles from "./PriceHero.module.css";

// What the markup says: the one of the last sale is remembered (RF-PR-02).
const markupText = (markup: number | null, last: number | null): string => {
  if (markup === null) return "Nunca se vendió: elegí el porcentaje";
  return `Con ${markup} % de ganancia${markup === last ? " · elegido la última vez" : ""}`;
};

export interface PriceHeroProps {
  // The phone shows the price alone, without «Precio de venta sugerido» over it.
  hasLabel?: boolean;
}

// The suggested sale price, big, and the markup it has; a new price flashes in place.
export const PriceHero = ({ hasLabel = true }: PriceHeroProps): JSX.Element => {
  const state = useProduct();
  const { product } = state.file.value;
  const markup = state.markup.value;
  const price = priceFromCost(product, markup, null).unitPrice;
  const flash = useFlash<HTMLSpanElement>(price === null ? null : formatThousands(price));
  return (
    <div class={styles.hero}>
      {hasLabel && <span class={styles.label}>Precio de venta sugerido</span>}
      <span ref={flash} class={styles.heroN} data-keep>
        {price === null ? <span class={styles.quiet}>Elegí el %</span> : <Amount value={price} />}
      </span>
      <span class={styles.quiet}>{markupText(markup, product.lastMarkup)}</span>
    </div>
  );
};
