import type { ComponentChildren, JSX } from "preact";
import { Icon } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { Suggestion } from "./Suggestion";
import { useFinder, type Finder } from "./useFinder";
import styles from "./ProductFinder.module.css";

export interface ProductFinderProps {
  products: Product[];
  placeholder: string;
  isLarge?: boolean;
  // What each result shows on the right (the price in Vender).
  meta?: (product: Product) => ComponentChildren;
  onPick: (product: Product) => void;
}

const Results = ({ finder, meta }: { finder: Finder; meta: ProductFinderProps["meta"] }): JSX.Element => (
  // mousedown would blur the field before the click picks.
  <div class={styles.pop} role="listbox" onMouseDown={(event) => event.preventDefault()}>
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
  meta,
  onPick,
}: ProductFinderProps): JSX.Element => {
  const finder = useFinder(products, onPick);
  return (
    <div ref={finder.wrap} class={styles.find}>
      <label class={`${styles.search} ${isLarge ? styles.lg : ""}`}>
        <Icon name="search" class={styles.icon} />
        <input
          value={finder.query}
          placeholder={placeholder}
          autocomplete="off"
          role="combobox"
          aria-expanded={finder.isShown}
          onInput={(event) => finder.onInput(event.currentTarget.value)}
          onFocus={finder.onFocus}
          onKeyDown={finder.onKey}
        />
      </label>
      {finder.isShown && <Results finder={finder} meta={meta} />}
    </div>
  );
};
