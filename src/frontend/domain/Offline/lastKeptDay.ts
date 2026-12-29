// RF-SC-34: the day something was last kept on this device, so Ingreso can say «de ayer»: what is kept says nothing without its
// key. It names nobody.
import { localValue } from "@modules/ui-kit/client/storage/localValue";

const KEY = "ferrebress-offline-day";

export const lastKeptDay = {
  read: (): string | null => localValue.read(KEY),
  write: (day: string): void => localValue.write(KEY, day),
};
