// CU-06 RF-VE-01 RF-VE-10 RF-US-06 ADR-0035
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Overlay, OverlayFoot, useViewport } from "@modules/ui-kit/client/ui/index";
import type { CameraSample } from "../CameraSample/CameraSample";
import { useLinkedPhone } from "../LinkedPhone/useLinkedPhone";
import { useCamera } from "../CameraSample/useCamera";
import { ScanSource } from "./ScanSource";
import type { ScanVia } from "./scanVia";
import { ScanViaButton } from "./ScanViaButton";
import { useScanRead } from "./useScanRead";
import styles from "./BarcodeScanner.module.css";

export interface ScanDialogProps {
  // The simulated camera (mocks mode); null: the device's camera.
  sample: CameraSample | null;
  onRead: (code: string) => void;
  onClose: () => void;
  // What replaces the camera once the code is read (an unknown code asks for its product).
  after?: ComponentChildren;
}

interface ScanFootProps {
  via: ScanVia;
  // Null when the camera cannot be switched (on the phone, without a linked phone, or once read).
  phoneOwner: string | null;
  onSwitch: () => void;
  onClose: () => void;
}

// The phone uses only its own camera; the computer can switch until the code is read.
const switchOwner = (owner: string | null, isPhone: boolean, isRead: boolean): string | null =>
  isPhone || isRead ? null : owner;

const ScanFoot = ({ via, phoneOwner, onSwitch, onClose }: ScanFootProps): JSX.Element => {
  const start = (
    <span>
      {phoneOwner !== null && <ScanViaButton via={via} phoneOwner={phoneOwner} onSwitch={onSwitch} />}
    </span>
  );
  return (
    <OverlayFoot start={start}>
      <Button variant="plain" onClick={onClose}>
        Cancelar
      </Button>
    </OverlayFoot>
  );
};

// Escanear (RF-VE-01): the computer opens its own camera, and the same window switches to the linked
// phone (useLinkedPhone) until the code is read; the phone uses only its own. The code is read and the window moves on by itself. The camera is on only
// while it is in sight (ADR-0035 §2).
export const ScanDialog = (props: ScanDialogProps): JSX.Element => {
  const { sample, onRead, onClose, after } = props;
  const isPhone = useViewport().isPhone.value;
  const phoneOwner = useLinkedPhone();
  const [via, setVia] = useState<ScanVia>(isPhone ? "own" : "computer");
  const camera = useCamera(sample, via !== "phone" && !after);
  const isRead = useScanRead({
    via,
    sample,
    video: camera.video,
    isBlocked: camera.problem !== null,
    onRead,
  });
  const foot = (
    <ScanFoot
      via={via}
      phoneOwner={switchOwner(phoneOwner, isPhone, isRead)}
      onSwitch={() => setVia(via === "phone" ? "computer" : "phone")}
      onClose={onClose}
    />
  );
  return (
    <Overlay title="Escanear" icon="scan-barcode" isIconDesktopOnly foot={foot} onClose={onClose}>
      <div class={styles.stack}>{after ?? <ScanSource via={via} camera={camera} isRead={isRead} />}</div>
    </Overlay>
  );
};
