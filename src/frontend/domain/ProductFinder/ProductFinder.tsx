import type { ComponentChildren, JSX } from "preact";
import { formatPercent } from "@lib/format/formatPercent";
import { SearchField } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import type { CatalogPrep } from "./catalogPrep";
import { PrepNotice } from "./PrepNotice";
import { Suggestion } from "./Suggestion";
import { useFinder, type Finder } from "./useFinder";
import styles from "./ProductFinder.module.css";
import prepStyles from "./PrepNotice.module.css";

export interface ProductFinderProps {
  products: Product[];
  placeholder: string;
  isLarge?: boolean;
  // Inside a window the suggestions take their place below the field, instead of floating.
  isInline?: boolean;
  // What each result shows on the right (the price in Vender).
  meta?: (product: Product) => ComponentChildren;
  // RF-LP-19: while the products arrive for the first time; it searches once they are in.
  prep?: CatalogPrep | null | undefined;
  onPick: (product: Product) => void;
}

interface ResultsProps {
  finder: Finder;
  meta: ProductFinderProps["meta"];
  isInline: boolean | undefined;
  prep: CatalogPrep | null | undefined;
}

const Hits = ({ finder, meta }: Pick<ResultsProps, "finder" | "meta">): JSX.Element => (
  <>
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
  </>
);

// Once the products are in, the list opens again with what was typed (its entrance replays).
const Results = ({ finder, meta, isInline, prep }: ResultsProps): JSX.Element => (
  // mousedown would blur the field before the click picks.
  <div
    class={`${styles.pop} ${isInline ? styles.inline : ""}`}
    role="listbox"
    key={prep ? "prep" : "hits"}
    onMouseDown={(event) => event.preventDefault()}
  >
    {prep ? <PrepNotice prep={prep} query={finder.query} /> : <Hits finder={finder} meta={meta} />}
  </div>
);

// RF-LP-19: a thin bar at the foot of the field while the products arrive.
const PrepBar = ({ prep }: { prep: CatalogPrep }): JSX.Element => (
  <span class={`${prepStyles.bar} ${prep.isStopped ? prepStyles.isStopped : ""}`}>
    <b style={{ width: `${prep.percent}%` }} />
  </span>
);

const placeholderOf = (placeholder: string, prep: CatalogPrep | null | undefined): string =>
  prep ? `Preparando los productos… ${formatPercent(Math.floor(prep.percent))}` : placeholder;

interface FieldProps {
  finder: Finder;
  props: ProductFinderProps;
}

const Field = ({ finder, props }: FieldProps): JSX.Element => (
  <div class={styles.field}>
    <SearchField
      size={props.isLarge ? "lg" : "md"}
      class={styles.search}
      value={finder.query}
      placeholder={placeholderOf(props.placeholder, props.prep)}
      inputProps={{
        isCombobox: true,
        isExpanded: finder.isShown,
        onFocus: finder.onFocus,
        onKeyDown: finder.onKey,
      }}
      onInput={finder.onInput}
    />
    {props.prep && <PrepBar prep={props.prep} />}
  </div>
);

// The same product finder in Vender, Inventario and Pedido (ADR-0012): up to five suggestions while
// typing, chosen with a tap or with the arrows and Enter.
export const ProductFinder = (props: ProductFinderProps): JSX.Element => {
  const { isInline, meta, prep } = props;
  // Nothing is searched (nor picked with Enter) until the products are in.
  const finder = useFinder(prep ? [] : props.products, props.onPick);
  return (
    <div ref={finder.wrap} class={`${styles.find} ${isInline ? styles.isInline : ""}`}>
      <Field finder={finder} props={props} />
      {finder.isShown && <Results finder={finder} meta={meta} isInline={isInline} prep={prep} />}
    </div>
  );
};
