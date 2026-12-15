import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { viewTransition } from "@lib/motion/viewTransition";
import type { Anomaly, AnomalyKind } from "@shared/anomalies/types";

export type KindFilter = AnomalyKind | "all";
// Days back the list reaches: «all», today (0), since yesterday (1), the last 7 days.
export type SinceFilter = "all" | "0" | "1" | "7";

export interface Anomalies {
  items: Signal<Anomaly[]>;
  kind: Signal<KindFilter>;
  since: Signal<SinceFilter>;
  isDoneShown: Signal<boolean>;
  // The one in the side card (computer) or in its page (phone).
  openId: Signal<string | null>;
  pageId: Signal<string | null>;
  shown: ReadonlySignal<Anomaly[]>;
  // The open one if it is in the list; else the first of the list.
  opened: ReadonlySignal<Anomaly | null>;
}

const isKindShown = (anomaly: Anomaly, kind: KindFilter): boolean => kind === "all" || anomaly.kind === kind;

const isDateShown = (anomaly: Anomaly, since: SinceFilter): boolean =>
  since === "all" || anomaly.daysAgo <= Number(since);

const isShown = (anomaly: Anomaly, store: Anomalies): boolean =>
  (store.isDoneShown.value || !anomaly.review) &&
  isKindShown(anomaly, store.kind.value) &&
  isDateShown(anomaly, store.since.value);

// CU-03: open ones and reviewed ones in one list, filtered by kind and date. The reviewed ones are in
// sight on the computer, where there is room; on the phone they are asked for.
export const createAnomalies = (items: Anomaly[], isPhone: boolean): Anomalies => {
  const store = {
    items: signal(items),
    kind: signal<KindFilter>("all"),
    since: signal<SinceFilter>("all"),
    isDoneShown: signal(!isPhone),
    openId: signal(items[0]?.id ?? null),
    pageId: signal<string | null>(null),
  } as Anomalies;
  store.shown = computed(() => store.items.value.filter((anomaly) => isShown(anomaly, store)));
  store.opened = computed(() => {
    const shown = store.shown.value;
    return shown.find(({ id }) => id === store.openId.value) ?? shown[0] ?? null;
  });
  return store;
};

// Filtering, the rows that stay slide to their place and the others fade (as Productos, T4).
export const refilter = (update: () => void): void => viewTransition(update, { types: ["rows"] });
