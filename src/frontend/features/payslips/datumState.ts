// RF-RS-61 RF-RS-62: how a datum stands in its owner's card. One that may be left empty is never missing: empty, it says what the receipt
// will say.
import type { SettingView } from "@modules/payslip/shared/payrollViews";
import { settings } from "@modules/payslip/shared/settings";

export interface DatumState {
  // Somebody still has to fill it in or confirm it.
  isOpen: boolean;
  isEmpty: boolean;
  button: string;
}

export const datumState = ({ setting, state }: SettingView): DatumState => {
  const { isOptional } = settings[setting];
  const isEmpty = state === "missing";
  const empty = isOptional ? "Agregar" : "Completar";
  return { isOpen: !isOptional && state !== "confirmed", isEmpty, button: isEmpty ? empty : "Actualizar" };
};
