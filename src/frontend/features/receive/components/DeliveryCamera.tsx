// CU-13 step 1 RF-CO-02 RF-GE-06 ADR-0035: the phone's window that photographs the delivery note for the computer.
import type { JSX } from "preact";
import { CameraView, grabFrame, Overlay, ShutterRow } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { useCamera } from "@domain/CameraSample/useCamera";

export interface DeliveryCameraProps {
  onPhoto: (photo: Blob) => void;
  onClose: () => void;
}

// The live camera framing the delivery note, and the shutter: its frame is the photo.
const Viewfinder = ({ onPhoto }: Pick<DeliveryCameraProps, "onPhoto">): JSX.Element => {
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

export const DeliveryCamera = ({ onPhoto, onClose }: DeliveryCameraProps): JSX.Element => (
  <Overlay title="Sacarle una foto al remito" icon="camera" onClose={onClose}>
    <Viewfinder onPhoto={onPhoto} />
  </Overlay>
);
