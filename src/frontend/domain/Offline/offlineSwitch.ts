// RF-SC-02, RF-SC-03 (ADR-0060): whether this device goes on selling without internet. Only in a build that has the function
// (VITE_OFFLINE; none that is published until the person's preference switches it on), and then as this device keeps it.
import { localValue } from "@modules/ui-kit/client/storage/localValue";

export const offlineSwitchKey = "ferrebress-offline";

export const offlineSwitch = {
  isOn: (): boolean => import.meta.env.VITE_OFFLINE === "1" && localValue.read(offlineSwitchKey) === "on",
};
