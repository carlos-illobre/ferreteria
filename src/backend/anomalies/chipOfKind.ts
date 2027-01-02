// S5 SRV-10, RF-AN-01: the chip each kind of anomaly shows under, as its look draws it (a look draws one without data
// too, with its title): the screen asks the server for a chip's kinds, and counts the open ones by chip.
import type { AnomalyKind } from "@shared/anomalies/types";
import { anomalyLooks, type ShownKind } from "./anomalyLooks";

const blank = {
  ...{ subject: "", data: null, originId: null, products: new Map(), requests: new Map(), cash: new Map() },
  ...{ who: "", times: 1, on: "", closedOn: null, at: new Date(0), now: new Date(0) },
};

export const chipOfKind = new Map(
  (Object.entries(anomalyLooks) as [ShownKind, (typeof anomalyLooks)[ShownKind]][]).map(
    ([type, look]): [ShownKind, AnomalyKind] => [type, look(blank).kind],
  ),
);
