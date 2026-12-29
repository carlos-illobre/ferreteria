// RF-SC-11: how close this device is to its limit without the server: in its last hour, or past it. It only compares two times;
// app/watchLimit.ts asks for it.
import { signal } from "@preact/signals";
import { offlineSwitch } from "./offlineSwitch";
import { serverContact } from "./serverContact";

// unknown: it does not know when the server last answered (a tab that opened during a cut): nor can it go on.
export type LimitPlace = "far" | "near" | "over" | "unknown";

const place = signal<LimitPlace>("far");

const placeNow = (): LimitPlace => {
  if (serverContact.isUnknown()) return "unknown";
  const hours = offlineSwitch.hours();
  if (serverContact.isTooLong(hours)) return "over";
  return serverContact.isTooLong(hours - 1) ? "near" : "far";
};

export const offlineLimit = {
  place,
  check: (): LimitPlace => (place.value = placeNow()),
  // Past it, or as if it were.
  isPast: (at: LimitPlace): boolean => at === "over" || at === "unknown",
};
