// RF-IN-11 RNF-08 RF-GE-06 ADR-0035
import type { JSX } from "preact";
import {
  Button,
  CameraView,
  Overlay,
  OverlayFoot,
  ShutterRow,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { CameraBlocked } from "../CameraBlocked/CameraBlocked";
import type { CameraSample } from "../CameraSample/CameraSample";
import { useCamera } from "../CameraSample/useCamera";
import { usePhotoShot } from "./usePhotoShot";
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

const CameraFoot = ({
  isReady,
  onUse,
  onClose,
}: {
  isReady: boolean;
  onUse: () => void;
  onClose: () => void;
}): JSX.Element => (
  <OverlayFoot back={{ onClick: onClose }}>
    <Button
      data-shortcut="window.main"
      variant="primary"
      offWhy={isReady ? null : "Primero sacá la foto."}
      onClick={onUse}
    >
      Usar esta foto
    </Button>
  </OverlayFoot>
);

// The camera to photograph a product: shoot, check it, and use it or shoot again; on the computer a
// saved image also works (docs/ux/lineamientos.md, photo rule).
export const PhotoCamera = ({ product, sample, onUse, onClose }: PhotoCameraProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const camera = useCamera(sample, true);
  const { shots, photo, shoot, pick } = usePhotoShot(sample, camera.video, onUse);
  const isTaken = shots > 0;
  const foot = <CameraFoot isReady={photo !== null} onUse={() => photo && onUse(photo)} onClose={onClose} />;
  return (
    <Overlay
      title={titleOf(product.photoUrl !== null, isPhone)}
      icon="camera"
      isIconDesktopOnly
      foot={foot}
      onClose={onClose}
    >
      <div class={styles.stack}>
        {camera.problem ? (
          <CameraBlocked problem={camera.problem} onRetry={camera.retry} />
        ) : (
          <CameraView
            scene={camera.scene}
            live={camera.isLive ? camera : undefined}
            look="photo"
            hint={isTaken ? "¿Se ve bien? Si no, sacala de nuevo" : "Centrá el producto en el recuadro"}
            isDone={isTaken}
            shot={shots}
          />
        )}
        <ShutterRow
          name={product.name}
          shutterLabel={isTaken ? "Sacarla de nuevo" : "Sacar la foto"}
          isAgain={isTaken}
          isDisabled={camera.problem !== null}
          onShoot={shoot}
          onFile={pick}
        />
      </div>
    </Overlay>
  );
};
