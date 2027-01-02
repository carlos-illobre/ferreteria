// CU-06 RF-VE-01 RF-VE-10 RF-US-06 RF-GE-06 ADR-0035
import type { JSX } from "preact";
import { CameraView } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "../CameraBlocked/CameraBlocked";
import type { Camera } from "../CameraSample/useCamera";
import { phoneConnect } from "../LinkedPhone/phoneConnect";
import { PhoneWait } from "./PhoneWait";
import { AskCamera } from "./AskCamera";
import { isOwnCamera } from "./isOwnCamera";
import type { ScanChoice } from "./useScanVia";
import styles from "./BarcodeScanner.module.css";

export interface ScanSourceProps {
  choice: ScanChoice;
  camera: Camera;
  isRead: boolean;
}

const OwnCamera = ({ camera, isRead }: Pick<ScanSourceProps, "camera" | "isRead">): JSX.Element =>
  camera.problem ? (
    <CameraBlocked problem={camera.problem} onRetry={camera.retry} />
  ) : (
    <div class={styles.view}>
      <CameraView
        scene={camera.scene}
        live={camera.isLive ? camera : undefined}
        look="barcode"
        hint={isRead ? "Leído" : "Acercá el código de barras a la cámara"}
        isDone={isRead}
      />
    </div>
  );

// Which camera, the wait for the linked phone, or how to connect one.
const PhoneSide = ({ choice, isRead }: Pick<ScanSourceProps, "choice" | "isRead">): JSX.Element => {
  const Connect = phoneConnect.View;
  if (choice.via === "ask") return <AskCamera choice={choice} />;
  if (choice.via === "connect" && Connect)
    return <Connect todo="escaneá" isLinked={choice.phoneOwner !== null} onLinked={choice.toPhone} />;
  return (
    <PhoneWait title="Escaneá con el celular" isRead={isRead}>
      {isRead ? "El celular leyó el código" : "En el celular se abrió la cámara. Lo que lea aparece acá."}
    </PhoneWait>
  );
};

// What reads the code: the viewfinder of this device's camera (or why it cannot, RF-GE-06), or the phone.
export const ScanSource = (props: ScanSourceProps): JSX.Element =>
  isOwnCamera(props.choice.via) ? <OwnCamera {...props} /> : <PhoneSide {...props} />;
