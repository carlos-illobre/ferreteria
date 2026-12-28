// CU-13 RF-CO-02 RF-US-06 RF-GE-06 RF-GE-08 ADR-0030 §2 ADR-0035
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Button, CameraView, grabFrame, Icon, Pill, useViewport } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { CameraBlocked } from "@domain/CameraBlocked/CameraBlocked";
import { useCamera, type Camera } from "@domain/CameraSample/useCamera";
import { useLinkedPhone } from "@domain/LinkedPhone/useLinkedPhone";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { receiveCameraSample } from "../api";
import { useReceive } from "../useReceive";
import styles from "./CameraCard.module.css";

// The computer takes the photo with the linked phone: what it shoots shows up here by itself.
const DesktopText = (): JSX.Element => {
  const receive = useReceive();
  const linkedPhone = useLinkedPhone();
  return (
    <div class={styles.text}>
      <div class={styles.badge}>
        <Icon name="camera" size="xl" />
      </div>
      <h2 class={text.section}>Sacale una foto al remito con el celular</h2>
      <div class={text.quiet}>Lo que fotografíes aparece acá solo.</div>
      {linkedPhone !== null && (
        <Pill tone="success" icon="smartphone">
          Celular conectado
        </Pill>
      )}
      <SpendNear />
      <Button
        variant="primary"
        size="lg"
        icon="camera"
        data-shortcut="receive.main"
        isBusy={receive.isShooting.value}
        onClick={() => receive.shoot(linkedPhone !== null)}
      >
        Sacar la foto
      </Button>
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
    if (!isLive) return undefined;
    receive.grab.value = async () => {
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
