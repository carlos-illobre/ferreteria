// CU-13 step 1 RF-CO-02 RF-GE-02 RF-GE-06 ADR-0030 §2 ADR-0035: the phone's camera for the computer's Recepción.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { CameraView, grabFrame, Overlay, ShutterRow } from "@modules/ui-kit/client/ui/index";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { useCamera } from "@domain/CameraSample/useCamera";
import { listenAskPhoto } from "../api";
import { photoSend } from "../photoSend";

const done = "Listo: la foto llegó a la computadora";

const isSent = (once: () => Promise<void>): Promise<boolean> =>
  once().then(
    () => true,
    () => false,
  );

// RF-GE-02: if it does not go, the notice offers «Reintentar»; closing it only means taking it again.
const send = async (photo: Blob): Promise<void> => {
  const once = photoSend(photo);
  if (await isSent(once)) showToast({ text: done, isOk: true });
  else
    showFailure({
      text: "No se pudo mandar la foto a la computadora",
      retriedText: done,
      onRetry: () => isSent(once),
      isClosable: true,
    });
};

// The live camera framing the delivery note, and the shutter: its frame is the photo.
const DeliveryCamera = ({ onPhoto }: { onPhoto: (photo: Blob) => void }): JSX.Element => {
  const camera = useCamera(null, true);
  if (camera.problem) return <CameraBlocked problem={camera.problem} onRetry={camera.retry} />;
  const shoot = (): void => {
    const live = camera.video.current;
    if (live?.videoWidth) void grabFrame(live).then(onPhoto);
  };
  return (
    <>
      <CameraView
        scene=""
        live={camera}
        look="photo"
        hint="Encuadrá el remito entero, de frente"
        isDone={false}
      />
      <ShutterRow name="Remito" onShoot={shoot} />
    </>
  );
};

// On the phone, over any screen: the computer's ask opens the camera; the photo goes to the computer, and the
// computer's cancel (it left Recepción) closes it.
export const PhotoForComputer = (): JSX.Element | null => {
  const [isOpen, setOpen] = useState(false);
  useEffect(() => listenAskPhoto(setOpen), []);
  if (!isOpen) return null;
  const onPhoto = (photo: Blob): void => {
    setOpen(false);
    void send(photo);
  };
  return (
    <Overlay title="Sacarle una foto al remito" icon="camera" onClose={() => setOpen(false)}>
      <DeliveryCamera onPhoto={onPhoto} />
    </Overlay>
  );
};
