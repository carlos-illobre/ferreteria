// CU-27 P-26: the store of an open sheet: its tab, the rows under its header and the row the arrows are at.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { SheetTab, SheetViewData } from "@shared/lists/sheetTypes";

export interface Sheet {
  data: SheetViewData;
  tabAt: Signal<number>;
  tab: ReadonlySignal<SheetTab>;
  // The rows that scroll under the header, by their place in the tab's rows; all of them without a header.
  lines: ReadonlySignal<number[]>;
  // The line the arrows are at (RF-VP-26); null until one is used.
  cursor: Signal<number | null>;
  chooseTab: (at: number) => void;
  // A key of the sheet: whether it was one that moves. page: how many lines are in sight.
  move: (key: string, page: number) => boolean;
}

const linesOf = ({ head, rows }: SheetTab): number[] => {
  const first = head === null ? 0 : head + 1;
  return Array.from({ length: rows.length - first }, (_, line) => line + first);
};

const steps: Record<string, (line: number, page: number, last: number) => number> = {
  ArrowDown: (line) => line + 1,
  ArrowUp: (line) => line - 1,
  PageDown: (line, page) => line + page,
  PageUp: (line, page) => line - page,
  Home: () => 0,
  End: (_line, _page, last) => last,
};

export const createSheet = (data: SheetViewData): Sheet => {
  const tabAt = signal(0);
  const cursor = signal<number | null>(null);
  const tab = computed(() => data.tabs[tabAt.value] as SheetTab);
  const lines = computed(() => linesOf(tab.value));
  return {
    data,
    tabAt,
    tab,
    lines,
    cursor,
    chooseTab: (at) => {
      tabAt.value = at;
      cursor.value = null;
    },
    move: (key, page) => {
      const step = steps[key];
      const last = lines.value.length - 1;
      if (!step || last < 0) return false;
      cursor.value = Math.min(Math.max(step(cursor.value ?? -1, page, last), 0), last);
      return true;
    },
  };
};
