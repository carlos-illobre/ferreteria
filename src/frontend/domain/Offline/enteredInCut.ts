// RF-SC-32 (CU-25): the opening without internet: Ingreso saw the cut, somebody shared their phone's data, and once this device can
// go on by itself it says so. Of this tab: Ingreso and the app are two pages.
import { computed, signal } from "@preact/signals";
import { isCatalogReady } from "@domain/DeviceCatalog/deviceCatalog";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { offlineDevice } from "./offlineDevice";

const KEY = "ferrebress-entered-in-cut";
const isIn = signal(false);

export const enteredInCut = {
  // Ingreso, in a cut.
  note: (): void => sessionValue.write(KEY, "1"),
  // The page whoever came in opens.
  start: (): void => {
    if (sessionValue.read(KEY) === null) return;
    sessionValue.write(KEY, null);
    isIn.value = true;
  },
  isReady: computed(() => isIn.value && offlineDevice.isReady.value && isCatalogReady.value),
  seen: (): void => void (isIn.value = false),
};
