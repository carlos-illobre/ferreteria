// CU-06 RF-VE-01 RF-VE-10 RF-US-06
import type { JSX } from "preact";
import { CameraView, Tile } from "@lib/ui/index";
import type { CameraSample } from "../CameraSample/CameraSample";
import type { ScanVia } from "./scanVia";
import styles from "./BarcodeScanner.module.css";

export interface ScanSourceProps {
  via: ScanVia;
  sample: CameraSample;
  isRead: boolean;
}

// With the linked phone the computer waits for what it reads (docs/ux/maqueta/fb.css .fb-wait).
const PhoneWait = ({ isRead }: { isRead: boolean }): JSX.Element => (
  <div class={`${styles.wait} ${isRead ? styles.isRead : ""}`}>
    <Tile icon="smartphone" tone="action" iconSize="l" class={styles.tile} />
    <div class={styles.section}>Escaneá con el celular</div>
    <span class={styles.quiet}>
      {isRead ? "El celular leyó el código" : "En el celular se abrió la cámara. Lo que lea aparece acá."}
    </span>
  </div>
);

// What reads the code: the viewfinder of this device's camera, or the wait for the linked phone.
export const ScanSource = ({ via, sample, isRead }: ScanSourceProps): JSX.Element =>
  via === "phone" ? (
    <PhoneWait isRead={isRead} />
  ) : (
    <CameraView
      scene={sample.scene}
      look="barcode"
      hint={isRead ? "Leído" : "Acercá el código de barras a la cámara"}
      isDone={isRead}
    />
  );
