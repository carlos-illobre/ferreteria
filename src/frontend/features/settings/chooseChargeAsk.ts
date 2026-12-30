// RF-VE-15: the switch of confirming before charging. The server says it back with the account, which this page and the device's
// copy for a cut then follow.
import { chargeAsk } from "@domain/ChargeAsk/chargeAsk";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { saveChargeAsk } from "./api";
import { chooseWithAccount } from "./chooseWithAccount";

export const chooseChargeAsk = (isOn: boolean): Promise<void> =>
  chooseWithAccount(
    () => saveChargeAsk({ isOn }),
    (account) => {
      chargeAsk.keep(account);
      void offlineDevice.keep(account);
    },
  );
