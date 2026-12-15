import type { ComponentChildren, JSX } from "preact";
import { SearchField } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { Suggestion } from "./Suggestion";
import { useFinder, type Finder } from "./useFinder";
import styles from "./ProductFinder.module.css";

export interface ProductFinderProps {
  products: Product[];
  placeholder: string;
  isLarge?: boolean;
  // Inside a window the suggestions take their place below the field, instead of floating.
  isInline?: boolean;
  // What each result shows on the right (the price in Vender).
  meta?: (product: Product) => ComponentChildren;
  onPick: (product: Product) => void;
}

interface ResultsProps {
  finder: Finder;
  meta: ProductFinderProps["meta"];
  isInline: boolean | undefined;
}

const Results = ({ finder, meta, isInline }: ResultsProps): JSX.Element => (
  // mousedown would blur the field before the click picks.
  <div
    class={`${styles.pop} ${isInline ? styles.inline : ""}`}
    role="listbox"
    onMouseDown={(event) => event.preventDefault()}
  >
    {finder.hits.map((product, index) => (
      <Suggestion
        key={product.id}
        product={product}
        words={finder.words}
        isActive={index === finder.active}
        meta={meta?.(product)}
        onPick={() => finder.pick(product)}
      />
    ))}
    {!finder.hits.length && <div class={styles.none}>{`No hay productos con «${finder.query.trim()}»`}</div>}
  </div>
);

// The same product finder in Vender, Inventario and Pedido (ADR-0012): up to five suggestions while
// typing, chosen with a tap or with the arrows and Enter.
export const ProductFinder = ({
  products,
  placeholder,
  isLarge,
  isInline,
  meta,
  onPick,
}: ProductFinderProps): JSX.Element => {
  const finder = useFinder(products, onPick);
  return (
    <div ref={finder.wrap} class={`${styles.find} ${isInline ? styles.isInline : ""}`}>
      <SearchField
        size={isLarge ? "lg" : "md"}
        class={styles.search}
        value={finder.query}
        placeholder={placeholder}
        inputProps={{
          isCombobox: true,
          isExpanded: finder.isShown,
          onFocus: finder.onFocus,
          onKeyDown: finder.onKey,
        }}
        onInput={finder.onInput}
      />
      {finder.isShown && <Results finder={finder} meta={meta} isInline={isInline} />}
    </div>
  );
};
