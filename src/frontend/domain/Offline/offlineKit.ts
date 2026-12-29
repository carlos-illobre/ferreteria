// The kit of openKit.ts, fetched and opened the first time something needs it, once for the page.
import type { OfflineKit } from "./openKit";

let opened: Promise<OfflineKit> | null = null;

export const offlineKit = (): Promise<OfflineKit> => {
  opened ??= import("./openKit").then(({ openKit }) => openKit());
  // A failure is not kept: the next time tries again.
  opened.catch(() => (opened = null));
  return opened;
};
