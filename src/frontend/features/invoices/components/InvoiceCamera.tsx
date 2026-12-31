// CU-15 RF-CO-04 RF-GE-06 RF-GE-08 ADR-0035: on the phone (the computer, domain/PhotoWindow) (Constitución 6: the invoice is photographed, not typed)
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { CameraView, grabFrame, ShutterRow, Stack } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { useCamera, type Camera } from "@domain/CameraSample/useCamera";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { invoiceCameraSample } from "../api";
import { takenHint } from "./takenHint";
import styles from "./InvoiceCamera.module.css";

export interface InvoiceCameraProps {
  isTaken: boolean;
  // The photo taken, to read.
  onPhoto: (photo: Blob) => void;
}

// The simulated camera's shot stands for a photo (mocks mode); the device's is its current frame, held still.
const shootWith = (camera: Camera, onPhoto: (photo: Blob) => void): void => {
  const live = camera.video.current;
  if (!camera.isLive) return onPhoto(new Blob([camera.scene], { type: "image/svg+xml" }));
  if (!live?.videoWidth) return;
  live.pause();
  void grabFrame(live).then(onPhoto);
};

const Viewfinder = ({ camera, isTaken }: { camera: Camera; isTaken: boolean }): JSX.Element => {
  if (camera.problem) return <CameraBlocked problem={camera.problem} onRetry={camera.retry} />;
  const hint = isTaken ? takenHint() : "Encuadrá la factura entera, de frente";
  return (
    <div class={`${styles.cam} ${isTaken ? styles.isTaken : ""}`}>
      <CameraView
        scene={camera.scene}
        live={camera.isLive ? camera : undefined}
        look="photo"
        hint={hint}
        isDone={isTaken}
        shot={Number(isTaken)}
      />
    </div>
  );
};

// The camera framing the invoice and the shutter; once shot it is read by itself.
export const InvoiceCamera = ({ isTaken, onPhoto }: InvoiceCameraProps): JSX.Element => {
  const [sample] = useState(invoiceCameraSample);
  const camera = useCamera(sample, true);
  return (
    <Stack>
      <Viewfinder camera={camera} isTaken={isTaken} />
      {!isTaken && <SpendNear />}
      <ShutterRow
        name="Factura de un proveedor"
        isDisabled={isTaken || camera.problem !== null}
        onShoot={() => shootWith(camera, onPhoto)}
      />
    </Stack>
  );
};
