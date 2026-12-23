// ADR-0035 (mocks mode): `?camara=real` in the address swaps the simulated camera for the device's for the rest
// of the tab, so the published preview can try the real camera on a phone or a laptop.
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";

const KEY = "camara";

export const isDeviceCamera = (): boolean => {
  if (new URLSearchParams(location.search).get(KEY) === "real") sessionValue.write(KEY, "real");
  return sessionValue.read(KEY) === "real";
};
