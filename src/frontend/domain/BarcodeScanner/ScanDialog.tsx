// CU-06 RF-VE-01 RF-VE-10 RF-US-06 ADR-0035
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { isCutHere } from "../Offline/isCutHere";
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
  // What goes over the camera (the codes the product already has).
  ahead?: ComponentChildren;
  // What replaces the camera once the code is read (an unknown code asks for its product).
  after?: ComponentChildren;
  // RF-SC-35: in a cut, where the phone is no help: closes it and goes to the finder.
  onSearch?: (() => void) | undefined;
}

interface ScanFootProps {
  via: ScanVia;
  // Null when the camera cannot be switched (on the phone, without a linked phone, or once read).
  phoneOwner: string | null;
  onSwitch: () => void;
  // Null when there is internet.
  onSearch: (() => void) | undefined;
  onClose: () => void;
}

// The phone uses only its own camera; the computer can switch until the code is read.
const switchOwner = (owner: string | null, isPhone: boolean, isRead: boolean): string | null =>
  isPhone || isRead ? null : owner;

const ScanFoot = ({ via, phoneOwner, onSwitch, onSearch, onClose }: ScanFootProps): JSX.Element => {
  const start = (
    <span>
      {phoneOwner !== null && <ScanViaButton via={via} phoneOwner={phoneOwner} onSwitch={onSwitch} />}
      {onSearch && (
        <Button variant="plain" icon="search" onClick={onSearch}>
          Buscar por nombre
        </Button>
      )}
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

// RF-SC-35: what the phone reads comes through the server: in a cut only this device's camera is left.
const useScanVia = (
  isPhone: boolean,
): { via: ScanVia; setVia: (via: ScanVia) => void; phoneOwner: string | null; isCut: boolean } => {
  const linked = useLinkedPhone();
  const isCut = isCutHere();
  const [chosen, setVia] = useState<ScanVia>(isPhone ? "own" : "computer");
  const isLost = isCut && chosen === "phone";
  return { via: isLost ? "computer" : chosen, setVia, phoneOwner: isCut ? null : linked, isCut };
};

// Escanear (RF-VE-01): the computer opens its own camera, and the same window switches to the linked
// phone (useLinkedPhone) until the code is read; the phone uses only its own. The code is read and the window moves on by itself. The camera is on only
// while it is in sight (ADR-0035 §2).
export const ScanDialog = (props: ScanDialogProps): JSX.Element => {
  const { sample, onRead, onClose, ahead, after, onSearch } = props;
  const isPhone = useViewport().isPhone.value;
  const { via, setVia, phoneOwner, isCut } = useScanVia(isPhone);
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
      onSearch={isCut ? onSearch : undefined}
      onSwitch={() => setVia(via === "phone" ? "computer" : "phone")}
      onClose={onClose}
    />
  );
  return (
    <Overlay title="Escanear" icon="scan-barcode" isIconDesktopOnly foot={foot} onClose={onClose}>
      <div class={styles.stack}>
        {ahead}
        {after ?? <ScanSource via={via} camera={camera} isRead={isRead} />}
      </div>
    </Overlay>
  );
};
