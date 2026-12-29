// CU-10 RF-VE-05 RF-VE-06 RF-VE-01
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { foldText } from "@modules/es-ar/shared/foldText";
import { SearchField } from "@modules/ui-kit/client/ui/index";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { searchProducts } from "@domain/ProductFinder/searchProducts";
import { Suggestion } from "@domain/ProductFinder/Suggestion";
import type { Product } from "@shared/sell/types";
import find from "@domain/ProductFinder/ProductFinder.module.css";
import styles from "./PaperDialog.module.css";

export interface PaperProductProps {
  product: string;
  // Picked from the list: no suggestions until it is typed again.
  isPicked: boolean;
  onType: (product: string) => void;
  onPick: (product: Product) => void;
}

const step = (active: number, by: number, count: number): number => (active + by + count) % count;

interface Finder {
  words: string[];
  hits: Product[];
  active: number;
  isShown: boolean;
  open: () => void;
  close: () => void;
  pick: (hit: Product) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onInput: (typed: string) => void;
}

// What was typed searched in the device's catalog, which suggestion Enter picks and whether the list shows.
const useFinder = ({ product, isPicked, onType, onPick }: PaperProductProps): Finder => {
  const { products, prep, ranks } = useDeviceCatalog();
  const [isOpen, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const words = foldText(product).split(/\s+/).filter(Boolean);
  const hits = isPicked || prep ? [] : searchProducts(products, words, { ranks });
  const isShown = isOpen && hits.length > 0;
  const pick = (hit: Product): void => {
    setOpen(false);
    onPick(hit);
  };
  const keys: Record<string, () => void> = {
    ArrowDown: () => setActive(step(active, 1, hits.length)),
    ArrowUp: () => setActive(step(active, -1, hits.length)),
    Enter: () => pick(hits[active] ?? (hits[0] as Product)),
    Escape: () => setOpen(false),
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const handle = keys[event.key];
    if (!isShown || !handle) return;
    event.preventDefault();
    handle();
  };
  const onInput = (typed: string): void => {
    setActive(0);
    setOpen(true);
    onType(typed);
  };
  return {
    words,
    hits,
    active,
    isShown,
    open: () => setOpen(true),
    close: () => setOpen(false),
    pick,
    onKeyDown,
    onInput,
  };
};

// The list stays while Tab goes over its suggestions; once one is picked the cursor goes back to the box, or it would fall
// out of the window with the list (RF-TE-08).
const useCursor = (finder: Finder) => {
  const wrap = useRef<HTMLDivElement>(null);
  const closing = useRef(0);
  const onFocusOut = (event: FocusEvent): void => {
    if (!wrap.current?.contains(event.relatedTarget as Node | null))
      closing.current = window.setTimeout(finder.close, 150);
  };
  // Back before it closed: it does not close, or it would take the cursor with it.
  const onFocusIn = (): void => clearTimeout(closing.current);
  const pick = (hit: Product): void => {
    wrap.current?.querySelector("input")?.focus();
    finder.pick(hit);
  };
  return { wrap, onFocusOut, onFocusIn, pick };
};

// The product of a paper line, searched in the device's catalog as in Vender: typing shows up to five
// suggestions, picked with a tap or with the arrows and Enter (RF-VE-01); only one picked can be saved.
export const PaperProduct = (props: PaperProductProps): JSX.Element => {
  const finder = useFinder(props);
  const { wrap, onFocusOut, onFocusIn, pick } = useCursor(finder);
  return (
    <div ref={wrap} class={find.find} onFocusOut={onFocusOut} onFocusIn={onFocusIn}>
      <SearchField
        class={styles.search}
        value={props.product}
        placeholder="Buscá el producto"
        inputProps={{
          isCombobox: true,
          isExpanded: finder.isShown,
          onFocus: finder.open,
          onKeyDown: finder.onKeyDown,
        }}
        onInput={finder.onInput}
      />
      {finder.isShown && (
        <div class={find.pop} role="listbox" onMouseDown={(event) => event.preventDefault()}>
          {finder.hits.map((hit, index) => (
            <Suggestion
              key={hit.id}
              product={hit}
              words={finder.words}
              isActive={index === finder.active}
              meta={null}
              onPick={() => pick(hit)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
