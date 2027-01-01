// CU-12 RF-CO-05: what is typed in a box of discounts, until it counts (Enter, or leaving the box). What is not understood
// stays, says why and is not saved.
import { type ReadonlySignal, type Signal, signal } from "@preact/signals";
import { chainSaid, chainText } from "@shared/orders/chainText";
import { type DiscountChain, isSameChain } from "@shared/orders/discountChain";
import { type ParsedChain, parseChain } from "@shared/orders/parseChain";

export interface TypingFacts {
  // Which box it is, among the order's.
  id: string;
  chain: DiscountChain;
  // What it is worth left empty: none, or a line's, the order's.
  whenEmpty?: DiscountChain | undefined;
  // The order's boxes that cannot be read.
  unread: Signal<ReadonlySet<string>>;
  // What is being typed; null while it is not understood, or once it is over.
  onType?: ((chain: DiscountChain | null) => void) | undefined;
  onChange: (chain: DiscountChain) => void;
}

export interface Typing {
  // null: nothing typed, the box shows what there is.
  text: ReadonlySignal<string | null>;
  problem: ReadonlySignal<string | null>;
  // What a screen reader says once it counted.
  said: ReadonlySignal<string>;
  write: (text: string) => void;
  save: () => void;
  // «Sumar otro»: what the box says then, ready for the next one.
  addOne: () => string;
  // Changed from somewhere else («✕», «Deshacer»), or the box is gone: what was typed is over.
  drop: () => void;
}

const markUnread = ({ unread, id }: TypingFacts, isUnread: boolean): void => {
  if (unread.value.has(id) === isUnread) return;
  const others = [...unread.value].filter((each) => each !== id);
  unread.value = new Set(isUnread ? [...others, id] : others);
};

const read = (text: string, { chain, whenEmpty = [] }: TypingFacts): ParsedChain =>
  text.trim() ? parseChain(text, chain) : { chain: whenEmpty };

// facts: the box's, as they are now.
export const createTyping = (facts: () => TypingFacts): Typing => {
  const text = signal<string | null>(null);
  const problem = signal<string | null>(null);
  const said = signal("");
  const keep = (next: string | null): void => {
    const now = facts();
    text.value = next;
    problem.value = null;
    markUnread(now, false);
    now.onType?.(next === null ? null : (read(next, now).chain ?? null));
  };
  const save = (): void => {
    if (text.value === null) return;
    const now = facts();
    const { chain, problem: why } = read(text.value, now);
    if (chain === undefined) {
      problem.value = why;
      markUnread(now, true);
      return;
    }
    keep(null);
    said.value = chainSaid(chain);
    if (!isSameChain(chain, now.chain)) now.onChange(chain);
  };
  const addOne = (): string => {
    const next = `${text.value ?? chainText(facts().chain)}+`;
    keep(next);
    return next;
  };
  const drop = (): void => {
    if (text.value !== null) keep(null);
  };
  return { text, problem, said, write: keep, save, addOne, drop };
};
