// CU-25 RF-SC-07 RF-SC-11: a charge that is not done says why, and the sale stays on the screen: always false.
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";

export const refuseCharge = (text: string): false => {
  showToast({ text, icon: "circle-alert" });
  return false;
};
