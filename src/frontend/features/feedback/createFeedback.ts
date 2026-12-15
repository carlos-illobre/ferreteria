import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { viewTransition } from "@lib/motion/viewTransition";
import type { Report, ReportKind, ReportState } from "@shared/feedback/types";

export type KindFilter = ReportKind | "all";

export interface Feedback {
  items: Signal<Report[]>;
  state: Signal<ReportState>;
  kind: Signal<KindFilter>;
  // The one in the side card (computer) or in its page (phone).
  openId: Signal<string | null>;
  pageId: Signal<string | null>;
  // The capture shown big: its report and its place among the report's captures.
  zoom: Signal<{ report: Report; index: number } | null>;
  shown: ReadonlySignal<Report[]>;
  // The open one if it is in the list; else the first of the list.
  opened: ReadonlySignal<Report | null>;
}

// CU-17: the list by state (pending first) and by kind.
export const createFeedback = (items: Report[]): Feedback => {
  const store = {
    items: signal(items),
    state: signal<ReportState>("open"),
    kind: signal<KindFilter>("all"),
    openId: signal(items[0]?.id ?? null),
    pageId: signal<string | null>(null),
    zoom: signal(null),
  } as Feedback;
  store.shown = computed(() =>
    store.items.value.filter(
      (report) =>
        report.state === store.state.value &&
        (store.kind.value === "all" || report.kind === store.kind.value),
    ),
  );
  store.opened = computed(() => {
    const shown = store.shown.value;
    return shown.find(({ id }) => id === store.openId.value) ?? shown[0] ?? null;
  });
  return store;
};

// Filtering, the rows that stay slide to their place and the others fade (as Productos, T4).
export const refilter = (update: () => void): void => viewTransition(update, { types: ["rows"] });
