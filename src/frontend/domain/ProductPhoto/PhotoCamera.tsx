// RF-IN-11 RF-US-04 RF-US-06 RNF-08 RF-GE-06 ADR-0035
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { localImages } from "@lib/image/localImages";
import { Button, Overlay, OverlayFoot, useViewport } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { isOwnCamera } from "../BarcodeScanner/isOwnCamera";
import { ScanViaButton } from "../BarcodeScanner/ScanViaButton";
import { useScanVia, type ScanChoice } from "../BarcodeScanner/useScanVia";
import type { CameraSample } from "../CameraSample/CameraSample";
import { usePhonePhoto, type PhonePhoto } from "../LinkedPhone/usePhonePhoto";
import { OwnShot } from "./OwnShot";
import { PhoneShot } from "./PhoneShot";
import { SentShot } from "./SentShot";
import styles from "./ProductPhoto.module.css";

export interface PhotoCameraProps {
  product: Product;
  // The simulated camera (mocks mode); null: the device's camera.
  sample: CameraSample | null;
  onUse: (photoUrl: string) => void;
  onClose: () => void;
}

const titleOf = (hasPhoto: boolean, isPhone: boolean): string => {
  if (!hasPhoto) return "Sacarle una foto";
  return isPhone ? "Otra foto" : "Sacarle otra foto";
};

interface CameraFootProps {
  choice: ScanChoice;
  onSwitch: () => void;
  // Null: no photo yet.
  onUse: (() => void) | null;
  onClose: () => void;
}

const CameraFoot = ({ choice, onSwitch, onUse, onClose }: CameraFootProps): JSX.Element => {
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
    <OverlayFoot back={{ onClick: onClose }} start={other}>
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

interface ShotProps extends Pick<PhotoCameraProps, "product" | "sample" | "onUse"> {
  choice: ScanChoice;
  phone: PhonePhoto;
  sent: string | null;
  onShot: (photoUrl: string | null) => void;
  onSent: (photoUrl: string | null) => void;
}

// The phone's photo to check, this device's camera, or what is going on with the phone.
const Shot = ({ product, sample, choice, phone, sent, onShot, onSent, onUse }: ShotProps): JSX.Element => {
  const { name } = product;
  if (sent) return <SentShot name={name} photoUrl={sent} onAgain={() => onSent(null)} onUse={onUse} />;
  if (isOwnCamera(choice.via)) return <OwnShot name={name} sample={sample} onShot={onShot} onUse={onUse} />;
  return <PhoneShot product={product} choice={choice} phone={phone} onUse={onUse} />;
};

// The camera to photograph a product: shoot, check it, and use it or shoot again. The computer opens its own and offers
// the linked phone, or to connect one (useScanVia); what the phone sends is checked here, and stays though the phone goes away.
export const PhotoCamera = ({ product, sample, onUse, onClose }: PhotoCameraProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const choice = useScanVia(isPhone);
  const [shot, setShot] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const photo = sent ?? shot;
  const phone = usePhonePhoto({
    productId: product.id,
    // Whatever its presence says: it may be locked with the photo on its way.
    isWanted: choice.isPhoneChosen && photo === null,
    onPhoto: (image) => setSent(localImages.add(image)),
  });
  const onSwitch = (): void => {
    setSent(null);
    choice.toOther();
  };
  const foot = (
    <CameraFoot
      choice={choice}
      onSwitch={onSwitch}
      onUse={photo === null ? null : () => onUse(photo)}
      onClose={onClose}
    />
  );
  return (
    <Overlay
      title={titleOf(product.photoUrl !== null, isPhone)}
      icon="camera"
      isIconDesktopOnly
      width={560}
      foot={foot}
      onClose={onClose}
    >
      <div class={styles.stack}>
        <Shot {...{ product, sample, choice, phone, sent, onUse }} onShot={setShot} onSent={setSent} />
      </div>
    </Overlay>
  );
};
