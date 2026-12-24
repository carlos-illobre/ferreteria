// CU-03 RF-AN-01, CU-12 RF-CO-06: the numbers of the menu, from the server once someone is signed in: the open
// anomalies of the kinds the person sees (Anomalías keeps them current while it is open; Recepción adds the ones it opens) and the orders that
// wait for their goods. A count that could not be asked keeps the one it had; one the person may not see is not asked
// (permisos.md «Lo que comparten varias pantallas»).
import { signal } from "@preact/signals";
import { canDo } from "@domain/Access/canDo";
import { anomalyCountRound } from "@domain/Anomaly/anomalyCountRound";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { getOpenAnomalyCount } from "@features/anomalies/api";
import { getAwaitingOrderCount } from "@features/orders/api";
import { anomalySeers } from "@shared/anomalies/anomalyCatalog";

const awaitingOrders = signal(0);

const ask = (isAllowed: boolean, count: () => Promise<number>): Promise<number> =>
  isAllowed ? count() : Promise.reject(new Error("Not allowed to see this count."));

const load = async (): Promise<void> => {
  const [anomalies, orders] = await Promise.allSettled([
    ask(canDo(...anomalySeers), getOpenAnomalyCount),
    ask(canDo("orders.manage", "receive.save"), getAwaitingOrderCount),
  ]);
  if (anomalies.status === "fulfilled") openAnomalyCount.value = anomalies.value;
  if (orders.status === "fulfilled") awaitingOrders.value = orders.value;
};

// S5 UI-5: another account or other permissions: the numbers start at 0 before asking (a failed or refused question
// keeps 0, never the one before's), in a new round.
const forget = (): void => {
  openAnomalyCount.value = 0;
  awaitingOrders.value = 0;
  anomalyCountRound.value += 1;
};

export const menuCounts = {
  // Read in a render, it redraws once the count arrives.
  get awaitingOrders(): number {
    return awaitingOrders.value;
  },
  load,
  forget,
};
