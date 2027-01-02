// One result: photo, name, brand, presentation, supplier, stock and whether it was discontinued (RF-VE-01).
import type { ComponentChildren, JSX } from "preact";
import { Pill, Thumb } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { DoubtPill } from "../ProductRow/DoubtPill";
import { StockLabel } from "../StockLabel/StockLabel";
import { MarkedName } from "./MarkedName";
import styles from "./ProductFinder.module.css";
import { thumbOf } from "./thumbOf";

export interface SuggestionProps {
  product: Product;
  words: string[];
  isActive: boolean;
  meta: ComponentChildren;
  onPick: () => void;
}

export const Suggestion = ({ product, words, isActive, meta, onPick }: SuggestionProps): JSX.Element => (
  <button
    type="button"
    role="option"
    aria-selected={isActive}
    class={`${styles.sug} ${isActive ? styles.isActive : ""}`}
    onClick={onPick}
  >
    <Thumb src={thumbOf(product)} size="sm" />
    <span class={styles.nm}>
      <span class={styles.name}>
        <MarkedName name={product.name} words={words} />
      </span>
      <span class={styles.facts}>
        {`${product.brand} · ${product.presentation} · ${product.supplier} · `}
        <StockLabel product={product} />
        {product.isDiscontinued && (
          <>
            {" "}
            <Pill tone="urgent">Discontinuado</Pill>
          </>
        )}
        <DoubtPill product={product} />
      </span>
    </span>
    {meta}
  </button>
);
