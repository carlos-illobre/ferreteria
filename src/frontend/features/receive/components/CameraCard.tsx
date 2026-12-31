// CU-13 RF-CO-02 RF-GE-06 RF-GE-08 RF-GE-19 ADR-0035
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Button, CameraView, grabFrame, Icon, useViewport } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { useCamera, type Camera } from "@domain/CameraSample/useCamera";
import { LazyDocumentPhoto } from "@domain/PhotoWindow/LazyDocumentPhoto";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { receiveCameraSample } from "../api";
import { useReceive } from "../useReceive";
import styles from "./CameraCard.module.css";

// The computer opens the window with its camera, or the phone's (RF-GE-19); the photo used is read.
const DesktopText = (): JSX.Element => {
  const receive = useReceive();
  const [isOpen, setOpen] = useState(false);
  const close = (): void => setOpen(false);
  const use = (photo: File): void => {
    close();
    void receive.read(photo);
  };
  return (
    <div class={styles.text}>
      <div class={styles.badge}>
        <Icon name="camera" size="xl" />
      </div>
      <h2 class={text.section}>Sacale una foto al remito</h2>
      <div class={text.quiet}>Con la cámara de la computadora o con la del celular.</div>
      <SpendNear />
      <Button
        variant="primary"
        size="lg"
        icon="camera"
        data-shortcut="receive.main"
        onClick={() => setOpen(true)}
      >
        Sacar la foto
      </Button>
      {isOpen && <LazyDocumentPhoto kind="deliveryNote" onPhoto={use} onClose={close} />}
    </div>
  );
};

// The phone's camera with the frame to fit the delivery note in (its button is in the bar at the bottom); the
// simulated one (mocks mode) shows only the frame.
const PhoneText = (): JSX.Element => (
  <>
    <span class={styles.frame} />
    <div class={styles.text}>
      <Icon name="camera" size="xl" />
      <div class={text.quiet}>Encuadrá el remito</div>
      <SpendNear />
    </div>
  </>
);

// «Sacar la foto» takes the live image's current frame, held still.
const useGrab = (camera: Camera): void => {
  const receive = useReceive();
  const { isLive, video } = camera;
  useEffect(() => {
    receive.grab.value = async () => {
      // The simulated camera (mocks mode): any photo will do.
      if (!isLive) return new Blob();
      const live = video.current;
      if (!live?.videoWidth) return null;
      live.pause();
      return grabFrame(live);
    };
    return () => (receive.grab.value = null);
  }, [isLive, video, receive]);
};

const PhoneCamera = (): JSX.Element => {
  const [sample] = useState(receiveCameraSample);
  const camera = useCamera(sample, true);
  useGrab(camera);
  if (!camera.isLive) return <PhoneText />;
  if (camera.problem) return <CameraBlocked problem={camera.problem} onRetry={camera.retry} />;
  return (
    <div class={styles.live}>
      <CameraView scene="" live={camera} look="photo" hint="Encuadrá el remito" isDone={false} />
      <SpendNear />
    </div>
  );
};

// Step 1: the camera, with the frame to fit the delivery note in.
export const CameraCard = (): JSX.Element => (
  <div class={styles.cam}>
    {useViewport().isPhone.value ? (
      <PhoneCamera />
    ) : (
      <>
        <span class={styles.frame} />
        <DesktopText />
      </>
    )}
  </div>
);
