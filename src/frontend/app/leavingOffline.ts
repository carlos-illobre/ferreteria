// RF-SC-23 RF-SC-36 (CU-25): «Salir» with something kept on this device: with internet it went first (offlineSales.settle); what is
// left is asked about before leaving. Nothing of it goes: it waits for whoever made it. The window (frame/OfflineLeave) draws
// `leavingOffline`.
import { signal } from "@preact/signals";
import { offlineSales } from "@domain/Offline/offlineSales";

export interface LeavingOffline {
  // The sales that wait, and the ones nobody can read.
  sales: number;
  unreadable: number;
}

export const leavingOffline = signal<LeavingOffline | null>(null);

let decide: ((isLeaving: boolean) => void) | null = null;

export const answerOfflineLeave = (isLeaving: boolean): void => {
  leavingOffline.value = null;
  decide?.(isLeaving);
  decide = null;
};

const leftNow = async (): Promise<LeavingOffline> => {
  const kept = await offlineSales.settle();
  return { sales: kept?.sales.length ?? 0, unreadable: kept?.unreadable.length ?? 0 };
};

// Whether they leave. Tapped again while it asks, it is the same «Salir».
export const askOfflineLeave = async (): Promise<boolean> => {
  if (decide) return false;
  const { sales, unreadable } = await leftNow();
  if (sales + unreadable === 0) return true;
  return new Promise((resolve) => {
    decide = resolve;
    leavingOffline.value = { sales, unreadable };
  });
};
