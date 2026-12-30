// CU-06 RF-VE-01 RF-VE-10 RF-US-06 ADR-0035
import type { ComponentChildren, JSX } from "preact";
import { Button, Overlay, OverlayFoot, useViewport } from "@modules/ui-kit/client/ui/index";
import type { CameraSample } from "../CameraSample/CameraSample";
import { useCamera } from "../CameraSample/useCamera";
import { ScanSource } from "./ScanSource";
import { isOwnCamera } from "./isOwnCamera";
import { ScanViaButton } from "./ScanViaButton";
import { useScanRead } from "./useScanRead";
import { useScanVia, type ScanChoice } from "./useScanVia";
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
  choice: ScanChoice;
  // Once read, the camera is not switched.
  isRead: boolean;
  // Null when there is internet.
  onSearch: (() => void) | undefined;
  onClose: () => void;
}

const ScanFoot = ({ choice, isRead, onSearch, onClose }: ScanFootProps): JSX.Element => {
  const start = (
    <span>
      {choice.hasOther && !isRead && (
        <ScanViaButton via={choice.via} phoneOwner={choice.phoneOwner} onSwitch={choice.toOther} />
      )}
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

// Escanear (RF-VE-01): the computer opens its own camera, and the same window switches to the linked phone, or shows how
// to connect one (useScanVia), until the code is read; the phone uses only its own. The code is read and the window
// moves on by itself. The camera is on only while it is in sight (ADR-0035 §2).
export const ScanDialog = (props: ScanDialogProps): JSX.Element => {
  const { sample, onRead, onClose, ahead, after, onSearch } = props;
  const isPhone = useViewport().isPhone.value;
  const choice = useScanVia(isPhone);
  const { via, phoneOwner } = choice;
  const camera = useCamera(sample, isOwnCamera(via) && !after);
  const isRead = useScanRead({
    via,
    sample,
    video: camera.video,
    isBlocked: camera.problem !== null,
    onRead,
  });
  const foot = (
    <ScanFoot
      choice={choice}
      isRead={isRead || Boolean(after)}
      onSearch={choice.isCut ? onSearch : undefined}
      onClose={onClose}
    />
  );
  return (
    <Overlay title="Escanear" icon="scan-barcode" isIconDesktopOnly foot={foot} onClose={onClose}>
      <div class={styles.stack}>
        {ahead}
        {after ?? (
          <ScanSource
            via={via}
            camera={camera}
            isRead={isRead}
            isLinked={phoneOwner !== null}
            onLinked={choice.toPhone}
          />
        )}
      </div>
    </Overlay>
  );
};
