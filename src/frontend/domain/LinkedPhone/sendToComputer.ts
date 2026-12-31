// CU-13 RF-IN-11 RF-GE-02: the phone sends the computer the photo it took. If it does not go, the notice offers
// «Reintentar»; closing it only means taking it again.
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { photoSend, type PhotoWay } from "./photoSend";

const done = "Listo: la foto llegó a la computadora";

export const sendToComputer = async (photo: Blob, way: PhotoWay): Promise<void> => {
  const once = photoSend(photo, way);
  const isSent = (): Promise<boolean> =>
    once().then(
      () => true,
      () => false,
    );
  if (await isSent()) showToast({ text: done, isOk: true });
  else
    showFailure({
      text: "No se pudo mandar la foto a la computadora",
      retriedText: done,
      onRetry: isSent,
      isClosable: true,
    });
};
