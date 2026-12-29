// RF-VP-16 to RF-VP-19: what is searched in an open sheet: the rows that match, the one it is at and whether only they are
// seen.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { SheetTab } from "@shared/lists/sheetTypes";
import { sheetLines } from "./sheetLines";
import { sheetMatches, sheetWords } from "./sheetMatches";

export interface SheetSearch {
  query: ReadonlySignal<string>;
  words: ReadonlySignal<string[]>;
  // The rows of the open tab that match, by their place in its rows; and how many each tab has.
  matches: ReadonlySignal<number[]>;
  counts: ReadonlySignal<number[]>;
  // Which of the matches it is at.
  matchAt: Signal<number>;
  // The row of that match; undefined when there is none.
  current: ReadonlySignal<number | undefined>;
  isOnlyMatches: Signal<boolean>;
  find: (query: string) => void;
  // The next match (1) or the one before (-1), round and round.
  step: (by: 1 | -1) => void;
}

export const createSheetSearch = (tabs: SheetTab[], tabAt: ReadonlySignal<number>): SheetSearch => {
  const query = signal("");
  const matchAt = signal(0);
  const words = computed(() => sheetWords(query.value));
  const found = computed(() => tabs.map((tab) => sheetMatches(tab, sheetLines(tab), words.value)));
  const matches = computed(() => found.value[tabAt.value] as number[]);
  return {
    query,
    words,
    matches,
    counts: computed(() => found.value.map(({ length }) => length)),
    matchAt,
    current: computed(() => matches.value[matchAt.value]),
    isOnlyMatches: signal(false),
    find: (text) => {
      query.value = text;
      matchAt.value = 0;
    },
    step: (by) => {
      const total = matches.value.length;
      if (total) matchAt.value = (matchAt.value + by + total) % total;
    },
  };
};
