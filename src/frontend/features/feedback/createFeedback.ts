// CU-17: the list by state (pending first) and by kind, and what is being written about each report.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { createSelection, type Selection } from "@modules/ui-kit/client/store/createSelection";
import type { Report, ReportComment, ReportKind, ReportState } from "@shared/feedback/types";

export type ReportKindFilter = ReportKind | "all";

// One action on its way or failed: the same content is the same action (ADR-0028 §6).
export interface Sending {
  content: string;
  send: () => Promise<Report>;
  // Takes away the notice that it failed.
  closeNotice?: () => void;
}

export interface Feedback extends Selection<Report> {
  items: Signal<Report[]>;
  state: Signal<ReportState>;
  kind: Signal<ReportKindFilter>;
  // The capture shown big: its report and its place among the report's captures.
  zoom: Signal<{ report: Report; index: number } | null>;
  shown: ReadonlySignal<Report[]>;
  // Those being marked as done, until the backend answers.
  marking: Set<string>;
  // RF-EM-05: the comment being written under each report, kept while another one is open.
  drafts: Signal<Readonly<Record<string, string>>>;
  // The comment of theirs being corrected, and the report being edited (RF-EM-06), each in its window.
  correcting: Signal<ReportComment | null>;
  editing: Signal<string | null>;
  // What was sent and is not known to be saved, by what it is (sendOnce).
  sends: Map<string, Sending>;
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
    drafts: signal({}),
    correcting: signal(null),
    editing: signal(null),
    sends: new Map(),
    ...createSelection(shown, items[0]?.id ?? null),
  };
};
