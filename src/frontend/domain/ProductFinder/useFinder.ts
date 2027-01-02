// The finder's state: what was typed, the results and which one Enter picks.
import { useEffect, useRef, useState } from "preact/hooks";
import type { Product } from "@shared/sell/types";
import { wordsOf } from "./typedWord";

export interface Finder {
  query: string;
  words: string[];
  hits: Product[];
  active: number;
  isShown: boolean;
  wrap: { current: HTMLDivElement | null };
  pick: (product: Product) => void;
  onInput: (query: string) => void;
  onFocus: () => void;
  onKey: (event: KeyboardEvent) => void;
  // RF-VE-21: whether it has something for what was said.
  finds: (query: string) => boolean;
}

const useClickOutside = (onOutside: () => void): Finder["wrap"] => {
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onClick = (event: MouseEvent): void => {
      if (!wrap.current?.contains(event.target as Node)) onOutside();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return wrap;
};

// search: the products with some words (searchProducts).
export const useFinder = (
  search: (words: string[]) => Product[],
  onPick: (product: Product) => void,
): Finder => {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useClickOutside(() => setIsOpen(false));
  const words = wordsOf(query);
  const hits = search(words);
  const isShown = isOpen && words.length > 0;
  const pick = (product: Product): void => {
    setQuery("");
    setIsOpen(false);
    onPick(product);
  };
  const keys: Record<string, (hit: Product) => void> = {
    ArrowDown: () => setActive((active + 1) % hits.length),
    ArrowUp: () => setActive((active - 1 + hits.length) % hits.length),
    Enter: pick,
    Escape: () => setIsOpen(false),
  };
  const onKey = (event: KeyboardEvent): void => {
    const hit = hits[active];
    const handle = keys[event.key];
    if (!isShown || !hit || !handle) return;
    if (event.key !== "Escape") event.preventDefault();
    handle(hit);
  };
  const onInput = (value: string): void => {
    setQuery(value);
    setActive(0);
    setIsOpen(true);
  };
  const finds = (said: string): boolean => search(wordsOf(said)).length > 0;
  const onFocus = (): void => setIsOpen(true);
  return { query, words, hits, active, isShown, wrap, pick, onInput, onFocus, onKey, finds };
};
