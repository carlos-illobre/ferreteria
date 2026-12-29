// RF-SC-02, RF-SC-03: the switch of selling without internet. The server keeps it, and then says it with the account: the device
// follows that, so another person's computer never changes by itself.
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { saveOffline } from "./api";

const isSaved = (isOn: boolean): Promise<boolean> =>
  saveOffline({ isOn }).then(
    (account) => {
      void offlineDevice.keep(account);
      return true;
    },
    () => false,
  );

export const chooseOffline = async (isOn: boolean): Promise<void> => {
  if (await isSaved(isOn)) return;
  showFailure({
    text: "No se pudo guardar el cambio",
    retriedText: "Se guardó el cambio",
    isClosable: true,
    onRetry: () => isSaved(isOn),
  });
};
