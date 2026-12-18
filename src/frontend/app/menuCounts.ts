// CU-03 RF-AN-01, CU-12 RF-CO-06: the numbers of the menu, from the server once someone is signed in: the open
// anomalies (Anomalías keeps them current while it is open; Recepción adds the ones it opens) and the orders that
// wait for their goods. A count that could not be asked keeps the one it had.
import { signal } from "@preact/signals";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { getOpenAnomalyCount } from "@features/anomalies/api";
import { getAwaitingOrderCount } from "@features/orders/api";

const awaitingOrders = signal(0);

const load = async (): Promise<void> => {
  const [anomalies, orders] = await Promise.allSettled([getOpenAnomalyCount(), getAwaitingOrderCount()]);
  if (anomalies.status === "fulfilled") openAnomalyCount.value = anomalies.value;
  if (orders.status === "fulfilled") awaitingOrders.value = orders.value;
};

export const menuCounts = {
  // Read in a render, it redraws once the count arrives.
  get awaitingOrders(): number {
    return awaitingOrders.value;
  },
  load,
};
