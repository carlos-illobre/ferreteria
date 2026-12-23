// CU-03: open ones and reviewed ones in one list, filtered by kind and date. The reviewed ones are in
// sight on the computer, where there is room; on the phone they are asked for.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { createSelection, type Selection } from "@modules/ui-kit/client/store/createSelection";
import type { Anomaly, AnomalyKind } from "@shared/anomalies/types";

export type AnomalyKindFilter = AnomalyKind | "all";
// Days back the list reaches: «all», today (0), since yesterday (1), the last 7 days.
export type AnomalySinceFilter = "all" | "0" | "1" | "7";
// RF-LP-02, RNF-31: why a new parser could not be asked automatically (no token on the server, or GitHub not
// answering); the anomaly then offers its sample to download. Only on this screen: nothing is saved.
export type NoAutoRequest = "notConfigured" | "failed";

export interface Anomalies extends Selection<Anomaly> {
  items: Signal<Anomaly[]>;
  kind: Signal<AnomalyKindFilter>;
  since: Signal<AnomalySinceFilter>;
  isDoneShown: Signal<boolean>;
  shown: ReadonlySignal<Anomaly[]>;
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

export const createAnomalies = (items: Anomaly[], isPhone: boolean): Anomalies => {
  const all = signal(items);
  const kind = signal<AnomalyKindFilter>("all");
  const since = signal<AnomalySinceFilter>("all");
  const isDoneShown = signal(!isPhone);
  const shown = computed(() =>
    all.value.filter((anomaly) =>
      isShown(anomaly, { kind: kind.value, since: since.value, isDoneShown: isDoneShown.value }),
    ),
  );
  const noAutoRequest = signal<Record<string, NoAutoRequest>>({});
  const selection = createSelection(shown, items[0]?.id ?? null);
  return { items: all, kind, since, isDoneShown, shown, noAutoRequest, ...selection };
};
