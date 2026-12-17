// CU-13 RF-CO-02 RF-US-06 RF-GE-08
import type { JSX } from "preact";
import { Button, Icon, Pill, useViewport } from "@lib/ui/index";
import text from "@lib/theme/text.module.css";
import { useLinkedPhone } from "@domain/LinkedPhone/useLinkedPhone";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { useReceive } from "../useReceive";
import styles from "./CameraCard.module.css";

// The computer takes the photo with the linked phone: what it shoots shows up here by itself.
const DesktopText = (): JSX.Element => {
  const receive = useReceive();
  return (
    <div class={styles.text}>
      <div class={styles.badge}>
        <Icon name="camera" size="xl" />
      </div>
      <h2 class={text.section}>Sacale una foto al remito con el celular</h2>
      <div class={text.quiet}>Lo que fotografíes aparece acá solo.</div>
      {useLinkedPhone() !== null && (
        <Pill tone="success" icon="smartphone">
          Celular conectado
        </Pill>
      )}
      <SpendNear />
      <Button
        variant="primary"
        size="lg"
        icon="camera"
        isBusy={receive.isShooting.value}
        onClick={receive.shoot}
      >
        Sacar la foto
      </Button>
    </div>
  );
};

// The phone's own camera, the delivery note framed (its button is in the bar at the bottom).
const PhoneText = (): JSX.Element => (
  <div class={styles.text}>
    <Icon name="camera" size="xl" />
    <div class={text.quiet}>Encuadrá el remito</div>
    <SpendNear />
  </div>
);

// Step 1: the camera, with the frame to fit the delivery note in.
export const CameraCard = (): JSX.Element => (
  <div class={styles.cam}>
    <span class={styles.frame} />
    {useViewport().isPhone.value ? <PhoneText /> : <DesktopText />}
  </div>
);
