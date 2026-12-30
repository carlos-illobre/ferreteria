// CU-06 RF-VE-01 RF-VE-10 RF-US-06 RF-GE-06 ADR-0035
import type { JSX } from "preact";
import { CameraView, Tile } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "../CameraBlocked/CameraBlocked";
import type { Camera } from "../CameraSample/useCamera";
import { phoneConnect } from "../LinkedPhone/phoneConnect";
import type { ScanVia } from "./scanVia";
import styles from "./BarcodeScanner.module.css";

export interface ScanSourceProps {
  via: ScanVia;
  camera: Camera;
  isRead: boolean;
  isLinked: boolean;
  onLinked: () => void;
}

// With the linked phone the computer waits for what it reads.
const PhoneWait = ({ isRead }: { isRead: boolean }): JSX.Element => (
  <div class={`${styles.wait} ${isRead ? styles.isRead : ""}`}>
    <Tile icon="smartphone" tone="action" iconSize="l" class={styles.tile} />
    <div class={styles.section}>Escaneá con el celular</div>
    <span class={styles.quiet}>
      {isRead ? "El celular leyó el código" : "En el celular se abrió la cámara. Lo que lea aparece acá."}
    </span>
  </div>
);

const OwnCamera = ({ camera, isRead }: Pick<ScanSourceProps, "camera" | "isRead">): JSX.Element =>
  camera.problem ? (
    <CameraBlocked problem={camera.problem} onRetry={camera.retry} />
  ) : (
    <CameraView
      scene={camera.scene}
      live={camera.isLive ? camera : undefined}
      look="barcode"
      hint={isRead ? "Leído" : "Acercá el código de barras a la cámara"}
      isDone={isRead}
    />
  );

// What reads the code: the viewfinder of this device's camera (or why it cannot, RF-GE-06), the wait
// for the linked phone, or how to connect one.
export const ScanSource = (props: ScanSourceProps): JSX.Element => {
  const { via, isLinked, onLinked } = props;
  const Connect = phoneConnect.View;
  if (via === "connect" && Connect) return <Connect isLinked={isLinked} onLinked={onLinked} />;
  return via === "phone" ? <PhoneWait isRead={props.isRead} /> : <OwnCamera {...props} />;
};
