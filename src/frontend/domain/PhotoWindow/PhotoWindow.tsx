// RF-GE-19 RF-IN-11 RF-US-04 RF-US-06 RF-GE-06 ADR-0035
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { ImageSize } from "@lib/image/imageSizes";
import { localImages } from "@lib/image/localImages";
import { Button, Overlay, OverlayFoot, useViewport } from "@modules/ui-kit/client/ui/index";
import { isOwnCamera } from "../BarcodeScanner/isOwnCamera";
import { ScanViaButton } from "../BarcodeScanner/ScanViaButton";
import { useScanVia, type ScanChoice } from "../BarcodeScanner/useScanVia";
import type { CameraSample } from "../CameraSample/CameraSample";
import { usePhonePhoto, type PhonePhoto, type PhotoTarget } from "../LinkedPhone/usePhonePhoto";
import { OwnShot } from "./OwnShot";
import { photoKinds } from "./photoKinds";
import { PhoneShot } from "./PhoneShot";
import { pickImage } from "./pickImage";
import { SentShot } from "./SentShot";
import styles from "./PhotoWindow.module.css";

export interface PhotoWindowProps extends PhotoTarget {
  title: string;
  // Next to the shutter, what is being photographed.
  name: string;
  // The simulated camera (mocks mode); null: the device's camera.
  sample: CameraSample | null;
  // How much the photo is shrunk here; null: whole.
  size: ImageSize | null;
  // Under the camera.
  note?: ComponentChildren;
  // The photo's address (lib/image/localImages): it is whoever uses it who forgets it.
  onUse: (photoUrl: string) => void;
  onClose: () => void;
}

interface CameraFootProps {
  choice: ScanChoice;
  onSwitch: () => void;
  // Null: no photo yet.
  onUse: (() => void) | null;
  onClose: () => void;
}

const CameraFoot = ({ choice, onSwitch, onUse, onClose }: CameraFootProps): JSX.Element => {
  const back = { onClick: onClose };
  if (choice.via === "ask") return <OverlayFoot back={back} />;
  const other = choice.hasOther && (
    <ScanViaButton
      via={choice.via}
      phoneOwner={choice.phoneOwner}
      phoneLabel="Usar el celular"
      computerLabel="Usar la computadora"
      phoneVariant="soft"
      onSwitch={onSwitch}
    />
  );
  return (
    <OverlayFoot back={back} start={other}>
      <Button
        data-shortcut="window.main"
        variant="primary"
        offWhy={onUse ? null : "Primero sacá la foto."}
        onClick={() => onUse?.()}
      >
        Usar esta foto
      </Button>
    </OverlayFoot>
  );
};

interface ShotProps extends PhotoWindowProps {
  choice: ScanChoice;
  phone: PhonePhoto;
  sent: string | null;
  onShot: (photoUrl: string | null) => void;
  onAgain: () => void;
}

// The phone's photo to check, this device's camera, or what is going on with the phone.
const Shot = ({ choice, phone, sent, onShot, onAgain, ...props }: ShotProps): JSX.Element => {
  const { name, purpose, sample, size, note, onUse } = props;
  const onFile = (file: File): void => pickImage(file, size, onUse);
  if (sent) return <SentShot name={name} photoUrl={sent} onAgain={onAgain} onFile={onFile} />;
  if (!isOwnCamera(choice.via)) return <PhoneShot {...{ name, choice, phone, onFile }} />;
  return <OwnShot {...{ name, sample, size, note, onShot, onUse }} hint={photoKinds[purpose].hint} />;
};

// A photo not used is not kept in the memory: it may show somebody's data (RNF-01).
const useForgotten = (photo: string | null): (() => void) => {
  const isUsed = useRef(false);
  useEffect(
    () => () => {
      if (photo && !isUsed.current) localImages.forget(photo);
    },
    [photo],
  );
  return () => void (isUsed.current = true);
};

// Everywhere a photo is taken (RF-GE-19): shoot, check it, and use it or shoot again. The computer asks which camera: the
// linked phone's, or to connect one, or its own (useScanVia); what the phone sends is checked here, and stays though the
// phone goes away.
export const PhotoWindow = (props: PhotoWindowProps): JSX.Element => {
  const { title, purpose, productId, onUse, onClose } = props;
  const choice = useScanVia(useViewport().isPhone.value);
  const [shot, setShot] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const photo = sent ?? shot;
  const keep = useForgotten(photo);
  const phone = usePhonePhoto({
    ...{ purpose, productId },
    // Whatever its presence says: it may be locked with the photo on its way.
    isWanted: choice.isPhoneChosen && photo === null,
    onPhoto: (image) => setSent(localImages.add(image)),
  });
  const again = (): void => setSent(null);
  const onSwitch = (): void => {
    again();
    choice.toOther();
  };
  const use = (taken: string): void => {
    keep();
    onUse(taken);
  };
  const onUsed = photo === null ? null : (): void => use(photo);
  return (
    <Overlay
      title={title}
      icon="camera"
      isIconDesktopOnly
      width={560}
      foot={<CameraFoot {...{ choice, onSwitch, onClose }} onUse={onUsed} />}
      onClose={onClose}
    >
      <div class={styles.stack}>
        <Shot {...props} {...{ choice, phone, sent }} onShot={setShot} onAgain={again} />
      </div>
    </Overlay>
  );
};
