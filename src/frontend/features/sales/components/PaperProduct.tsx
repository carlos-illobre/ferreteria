// CU-10 RF-VE-05 RF-VE-06 RF-VE-01 RF-VE-16
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { SearchField } from "@modules/ui-kit/client/ui/index";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { searchProducts } from "@domain/ProductFinder/searchProducts";
import { Suggestion } from "@domain/ProductFinder/Suggestion";
import { wordsOf } from "@domain/ProductFinder/typedWord";
import type { Product, SoldBy } from "@shared/sell/types";
import find from "@domain/ProductFinder/ProductFinder.module.css";
import styles from "./PaperDialog.module.css";

export interface PaperProductProps {
  product: string;
  // Picked from the list: no suggestions until it is typed again.
  isPicked: boolean;
  // The ones like what the page said, drawn with the line (PaperNoted): while there are, the arrows and Enter of the box are
  // theirs, and nothing is searched.
  offered: Picked[];
  onType: (product: string) => void;
  onPick: (product: Picked) => void;
  // Which of the offered ones Enter picks; null: none.
  onMark: (at: number | null) => void;
}

type Picked = Pick<Product, "id" | "name"> & SoldBy;

const step = (active: number, by: number, count: number): number => (active + by + count) % count;

interface Open {
  isOpen: boolean;
  active: number;
  show: (isOpen: boolean) => void;
  mark: (at: number) => void;
}

// Whether its list is open, and which one Enter picks.
const useOpen = (onMark: PaperProductProps["onMark"]): Open => {
  const [isOpen, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const mark = (at: number): void => {
    setActive(at);
    onMark(at);
  };
  const show = (isNowOpen: boolean): void => {
    setOpen(isNowOpen);
    onMark(isNowOpen ? active : null);
  };
  return { isOpen, active, show, mark };
};

// What was typed searched in the device's catalog, only with the list open: a page may have 200 of these.
const useHits = ({ product, isPicked, offered }: PaperProductProps, isOpen: boolean): Product[] => {
  const { products, prep, ranks } = useDeviceCatalog();
  const isSearching = [isOpen, !isPicked, !prep, !offered.length].every(Boolean);
  return isSearching ? searchProducts(products, wordsOf(product), { ranks }) : [];
};

interface Finder {
  hits: Product[];
  active: number;
  isShown: boolean;
  open: () => void;
  close: () => void;
  pick: (hit: Picked) => void;
  onKeyDown: (event: KeyboardEvent) => void;
  onInput: (typed: string) => void;
}

// Which suggestion Enter picks and whether the list shows: the ones offered, or the ones found.
const useFinder = (props: PaperProductProps): Finder => {
  const { isOpen, active, show, mark } = useOpen(props.onMark);
  const hits = useHits(props, isOpen);
  const some: Picked[] = props.offered.length ? props.offered : hits;
  const isShown = isOpen && some.length > 0;
  const pick = (hit: Picked): void => {
    show(false);
    props.onPick(hit);
  };
  const keys: Record<string, () => void> = {
    ArrowDown: () => mark(step(active, 1, some.length)),
    ArrowUp: () => mark(step(active, -1, some.length)),
    Enter: () => pick(some[active] ?? (some[0] as Picked)),
    Escape: () => show(false),
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const handle = keys[event.key];
    if (!isShown || !handle) return;
    event.preventDefault();
    // Esc is of the list: not of the window, which would close with all that was loaded.
    event.stopPropagation();
    handle();
  };
  const onInput = (typed: string): void => {
    mark(0);
    show(true);
    props.onType(typed);
  };
  const [open, close] = [(): void => show(true), (): void => show(false)];
  return { hits, active, isShown, open, close, pick, onKeyDown, onInput };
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
  const pick = (hit: Picked): void => {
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
      {finder.hits.length > 0 && (
        <div class={find.pop} role="listbox" onMouseDown={(event) => event.preventDefault()}>
          {finder.hits.map((hit, index) => (
            <Suggestion
              key={hit.id}
              product={hit}
              words={wordsOf(props.product)}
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
