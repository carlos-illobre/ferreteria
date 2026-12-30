// RF-SC-02, RF-SC-03: the switch of selling without internet. The server keeps it, and then says it with the account: the device
// follows that, so another person's computer never changes by itself.
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { saveOffline } from "./api";
import { chooseWithAccount } from "./chooseWithAccount";

export const chooseOffline = (isOn: boolean): Promise<void> =>
  chooseWithAccount(
    () => saveOffline({ isOn }),
    (account) => void offlineDevice.keep(account),
  );
