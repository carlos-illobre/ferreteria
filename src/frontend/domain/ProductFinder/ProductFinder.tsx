// CU-06 RF-VE-01 RF-VE-21 ADR-0029: the product finder: by name, code or barcode, typed or spoken, over the device's catalog.
import type { ComponentChildren, JSX } from "preact";
import type { Product } from "@shared/sell/types";
import { useDeviceCatalog } from "../DeviceCatalog/useDeviceCatalog";
import { VoiceField } from "../Voice/VoiceField";
import type { CatalogPrep } from "./catalogPrep";
import { PrepNotice } from "./PrepNotice";
import type { SearchOrder } from "./searchProducts";
import { Suggestion } from "./Suggestion";
import { typedProducts } from "./typedProducts";
import { useFinder, type Finder } from "./useFinder";
import styles from "./ProductFinder.module.css";
import prepStyles from "./PrepNotice.module.css";

export interface ProductFinderProps {
  // A screen's own products; without them, the device's catalog and its first download (ADR-0029).
  products?: Product[];
  placeholder: string;
  isLarge?: boolean;
  // Inside a window the suggestions take their place below the field, instead of floating.
  isInline?: boolean;
  // What each result shows on the right (the price in Vender).
  meta?: (product: Product) => ComponentChildren;
  // RF-LP-19: while the products arrive for the first time; it searches once they are in. Only with `products`:
  // the device's catalog brings its own.
  prep?: CatalogPrep | null | undefined;
  // An order to a supplier: the stock does not change the order of the results (RF-VE-14).
  isBuying?: boolean;
  // The data-shortcut of its box.
  shortcut?: string;
  // The screen's main box: on the computer the cursor is in it when the screen opens (RF-TE-44).
  isMain?: boolean;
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

// The bar under it says how much: the phone's field has no room for the figure.
const placeholderOf = (placeholder: string, prep: CatalogPrep | null | undefined): string =>
  prep ? "Preparando los productos…" : placeholder;

interface FieldProps {
  finder: Finder;
  props: ProductFinderProps;
}

const Field = ({ finder, props }: FieldProps): JSX.Element => (
  <div class={styles.field}>
    <VoiceField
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
      data-shortcut={props.shortcut}
      data-main-box={props.isMain}
      onInput={finder.onInput}
      finds={finder.finds}
    />
    {props.prep && <PrepBar prep={props.prep} />}
  </div>
);

// The same product finder in Vender, Inventario and Pedido (ADR-0012): up to five suggestions while
// typing, chosen with a tap or with the arrows and Enter.
// A screen's own products, or else the device's catalog, with its first download.
const useProducts = (
  props: ProductFinderProps,
): Pick<ProductFinderProps, "products" | "prep"> & SearchOrder => {
  const device = useDeviceCatalog();
  return { ...(props.products ? props : device), ranks: device.ranks };
};

export const ProductFinder = (props: ProductFinderProps): JSX.Element => {
  const { isInline, isBuying, meta } = props;
  const { products = [], prep, ranks } = useProducts(props);
  // Nothing is searched (nor picked with Enter) until the products are in.
  const finder = useFinder(
    (words) => (prep ? [] : typedProducts(products, words, { ranks, isBuying })),
    props.onPick,
  );
  return (
    <div ref={finder.wrap} class={`${styles.find} ${isInline ? styles.isInline : ""}`}>
      <Field finder={finder} props={{ ...props, prep }} />
      {finder.isShown && <Results finder={finder} meta={meta} isInline={isInline} prep={prep} />}
    </div>
  );
};
