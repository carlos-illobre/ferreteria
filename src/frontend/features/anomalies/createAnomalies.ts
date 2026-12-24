// CU-03, S5 SRV-10: open ones and reviewed ones in one list, filtered by kind and date, a page at a time: the server
// filters and pages; the store keeps the pages loaded, how many of each kind are open and how many the filters leave,
// over the whole set. The reviewed ones are in sight on the computer, where there is room; on the phone they are asked
// for.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { createSelection, type Selection } from "@modules/ui-kit/client/store/createSelection";
import type { AnomaliesData, AnomaliesQuery, Anomaly, AnomalyKind } from "@shared/anomalies/types";

export type AnomalyKindFilter = AnomalyKind | "all";
// Days back the list reaches: «all», today (0), since yesterday (1), the last 7 days.
export type AnomalySinceFilter = "all" | "0" | "1" | "7";
// RF-LP-02, RNF-31: why a new parser could not be asked automatically (no token on the server, or GitHub not
// answering); the anomaly then offers its sample to download. Only on this screen: nothing is saved.
export type NoAutoRequest = "notConfigured" | "failed";

export interface Anomalies extends Selection<Anomaly> {
  // The pages loaded, as the server sent them.
  items: Signal<Anomaly[]>;
  kind: Signal<AnomalyKindFilter>;
  since: Signal<AnomalySinceFilter>;
  isDoneShown: Signal<boolean>;
  // The loaded ones the filters leave (one marked reviewed here leaves at once when the reviewed ones are hidden).
  shown: ReadonlySignal<Anomaly[]>;
  // Over the whole set: the open ones of each kind (the chips) and how many the filters leave («21 en la lista»).
  open: Signal<Partial<Record<AnomalyKind, number>>>;
  total: Signal<number>;
  // Where «Ver más antiguas» goes on from; undefined on the last page.
  next: Signal<string | undefined>;
  isLoading: Signal<boolean>;
  listCount: ReadonlySignal<number>;
  // By anomaly id.
  noAutoRequest: Signal<Record<string, NoAutoRequest>>;
}

const isKindShown = (anomaly: Anomaly, kind: AnomalyKindFilter): boolean =>
  kind === "all" || anomaly.kind === kind;

const isDateShown = (anomaly: Anomaly, since: AnomalySinceFilter): boolean =>
  since === "all" || anomaly.daysAgo <= Number(since);

interface Filters {
  kind: AnomalyKindFilter;
  since: AnomalySinceFilter;
  isDoneShown: boolean;
}

const isShown = (anomaly: Anomaly, { kind, since, isDoneShown }: Filters): boolean =>
  (isDoneShown || !anomaly.review) && isKindShown(anomaly, kind) && isDateShown(anomaly, since);

// What the server is asked for with the filters in use; the first page unless told where to go on.
export const queryOf = (store: Anomalies, after?: string): AnomaliesQuery => ({
  ...(store.kind.value === "all" ? {} : { kind: store.kind.value }),
  ...(store.since.value === "all" ? {} : { since: store.since.value }),
  done: store.isDoneShown.value ? "1" : "0",
  ...(after ? { after } : {}),
});

// The phone starts without the reviewed ones: the first page is asked that way.
export const firstQuery = (isPhone: boolean): AnomaliesQuery => ({ done: isPhone ? "0" : "1" });

export const createAnomalies = (data: AnomaliesData, isPhone: boolean): Anomalies => {
  const all = signal(data.anomalies);
  const kind = signal<AnomalyKindFilter>("all");
  const since = signal<AnomalySinceFilter>("all");
  const isDoneShown = signal(!isPhone);
  const shown = computed(() =>
    all.value.filter((anomaly) =>
      isShown(anomaly, { kind: kind.value, since: since.value, isDoneShown: isDoneShown.value }),
    ),
  );
  const total = signal(data.total);
  const selection = createSelection(shown, data.anomalies[0]?.id ?? null);
  return {
    ...{ items: all, kind, since, isDoneShown, shown, open: signal(data.open), total },
    ...{ next: signal(data.next), isLoading: signal(false), noAutoRequest: signal({}) },
    listCount: computed(() => total.value - (all.value.length - shown.value.length)),
    ...selection,
  };
};
