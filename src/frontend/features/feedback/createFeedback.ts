// CU-17: the list by state (pending first) and by kind.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { createSelection, type Selection } from "@modules/ui-kit/client/store/createSelection";
import type { Report, ReportKind, ReportState } from "@shared/feedback/types";

export type ReportKindFilter = ReportKind | "all";

export interface Feedback extends Selection<Report> {
  items: Signal<Report[]>;
  state: Signal<ReportState>;
  kind: Signal<ReportKindFilter>;
  // The capture shown big: its report and its place among the report's captures.
  zoom: Signal<{ report: Report; index: number } | null>;
  shown: ReadonlySignal<Report[]>;
  // Those being marked as done, until the backend answers.
  marking: Set<string>;
}

export const createFeedback = (items: Report[]): Feedback => {
  const all = signal(items);
  const state = signal<ReportState>("open");
  const kind = signal<ReportKindFilter>("all");
  const shown = computed(() =>
    all.value.filter(
      (report) => report.state === state.value && (kind.value === "all" || report.kind === kind.value),
    ),
  );
  return {
    items: all,
    state,
    kind,
    zoom: signal(null),
    shown,
    marking: new Set(),
    ...createSelection(shown, items[0]?.id ?? null),
  };
};
