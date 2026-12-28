// CU-27 P-26: the store of an open sheet: its tab, the rows under its header and the row the arrows are at.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { SheetTab, SheetViewData } from "@shared/lists/sheetTypes";
import { createSheetSearch, type SheetSearch } from "./createSheetSearch";
import { sheetLines } from "./sheetLines";

export interface OpenRow {
  // Its place in the tab's rows, and the column that was touched.
  at: number;
  column: number;
}

export interface Sheet {
  data: SheetViewData;
  tabAt: Signal<number>;
  tab: ReadonlySignal<SheetTab>;
  search: SheetSearch;
  // Only the rows that match are in sight (RF-VP-17).
  isOnlyMatches: ReadonlySignal<boolean>;
  // The rows that scroll under the header, by their place in the tab's rows; only the ones that match, if asked.
  lines: ReadonlySignal<number[]>;
  // The line the arrows are at (RF-VP-26); null until one is used.
  cursor: Signal<number | null>;
  // The row whose data are open (RF-VP-21); null for none.
  opened: Signal<OpenRow | null>;
  chooseTab: (at: number) => void;
  // The arrows come in from the search: at the match it is at.
  enter: () => void;
  // Opens the row the arrows are at; whether there was one.
  openCursor: () => boolean;
  // A key of the sheet: whether it was one that moves. page: how many lines are in sight.
  move: (key: string, page: number) => boolean;
}

const steps: Record<string, (line: number, page: number, last: number) => number> = {
  ArrowDown: (line) => line + 1,
  ArrowUp: (line) => line - 1,
  PageDown: (line, page) => line + page,
  PageUp: (line, page) => line - page,
  Home: () => 0,
  End: (_line, _page, last) => last,
};

interface Place {
  line: number;
  page: number;
  last: number;
}

// The line a key goes to; null when it does not move, or there is no line.
const lineAfter = (key: string, { line, page, last }: Place): number | null => {
  const step = steps[key];
  if (!step || last < 0) return null;
  return Math.min(Math.max(step(line, page, last), 0), last);
};

export const createSheet = (data: SheetViewData): Sheet => {
  const tabAt = signal(0);
  const cursor = signal<number | null>(null);
  const opened = signal<OpenRow | null>(null);
  const tab = computed(() => data.tabs[tabAt.value] as SheetTab);
  const search = createSheetSearch(data.tabs, tabAt);
  const isOnly = computed(() => search.isOnlyMatches.value && search.words.value.length > 0);
  const lines = computed(() => (isOnly.value ? search.matches.value : sheetLines(tab.value)));
  return {
    data,
    tabAt,
    tab,
    search,
    isOnlyMatches: isOnly,
    lines,
    cursor,
    opened,
    chooseTab: (at) => {
      tabAt.value = at;
      search.matchAt.value = 0;
      cursor.value = null;
    },
    enter: () => {
      const line = lines.value.indexOf(search.current.value ?? -1);
      if (line >= 0) cursor.value = line;
    },
    openCursor: () => {
      const at = lines.value[cursor.value ?? -1];
      if (at === undefined) return false;
      opened.value = { at, column: 0 };
      return true;
    },
    move: (key, page) => {
      const line = lineAfter(key, { line: cursor.value ?? -1, page, last: lines.value.length - 1 });
      if (line === null) return false;
      cursor.value = line;
      return true;
    },
  };
};
