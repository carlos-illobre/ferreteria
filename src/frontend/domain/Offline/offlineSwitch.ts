// RF-SC-02, RF-SC-03, RF-SC-11 (ADR-0060): whether this device goes on selling without internet, and for how many hours, as the
// server last said it for whoever was in. Only where the function is (hasOffline).
import { signal } from "@preact/signals";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { hasOffline } from "./hasOffline";

export interface OfflineChoice {
  isOn: boolean;
  hours: number;
}

export const offlineSwitchKey = "ferrebress-offline";

// Until the server says it.
const none: OfflineChoice = { isOn: false, hours: 12 };
// Raised when it changes here: what a screen reads is drawn again.
const changes = signal(0);

const isChoice = (value: unknown): value is OfflineChoice => {
  const { isOn, hours } = (value ?? {}) as Partial<OfflineChoice>;
  return typeof isOn === "boolean" && Number(hours) >= 1 && Number(hours) <= 24;
};

const read = (): OfflineChoice => {
  try {
    const kept: unknown = JSON.parse(localValue.read(offlineSwitchKey) ?? "null");
    return isChoice(kept) ? kept : none;
  } catch {
    return none;
  }
};

export const offlineSwitch = {
  isOn: (): boolean => hasOffline() && changes.value >= 0 && read().isOn,
  hours: (): number => read().hours,
  keep: ({ isOn, hours }: OfflineChoice): void => {
    localValue.write(offlineSwitchKey, JSON.stringify({ isOn, hours }));
    changes.value = changes.peek() + 1;
  },
};
