// RF-IN-11 RF-GE-06 ADR-0035: a product's photo with this device's own camera: shoot, check it, or shoot again; on the
// computer a saved image also works (docs/ux/lineamientos.md, photo rule).
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { CameraView, ShutterRow } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "../CameraBlocked/CameraBlocked";
import type { CameraSample } from "../CameraSample/CameraSample";
import { useCamera } from "../CameraSample/useCamera";
import { usePhotoShot } from "./usePhotoShot";
import styles from "./ProductPhoto.module.css";

export interface OwnShotProps {
  name: string;
  // The simulated camera (mocks mode); null: the device's camera.
  sample: CameraSample | null;
  // The photo taken, once it is ready; null: none, or this camera is no longer the one in use.
  onShot: (photoUrl: string | null) => void;
  // A saved image is used as it is.
  onUse: (photoUrl: string) => void;
}

export const OwnShot = ({ name, sample, onShot, onUse }: OwnShotProps): JSX.Element => {
  const camera = useCamera(sample, true);
  const { shots, photo, shoot, pick } = usePhotoShot(sample, camera.video, onUse);
  const isTaken = shots > 0;
  useEffect(() => {
    onShot(photo);
    return () => onShot(null);
  }, [photo]);
  return (
    <>
      {camera.problem ? (
        <CameraBlocked problem={camera.problem} onRetry={camera.retry} />
      ) : (
        <div class={styles.view}>
          {" "}
          <CameraView
            scene={camera.scene}
            live={camera.isLive ? camera : undefined}
            look="photo"
            hint={isTaken ? "¿Se ve bien? Si no, sacala de nuevo" : "Centrá el producto en el recuadro"}
            isDone={isTaken}
            shot={shots}
          />
        </div>
      )}
      <ShutterRow
        name={name}
        shutterLabel={isTaken ? "Sacarla de nuevo" : "Sacar la foto"}
        isAgain={isTaken}
        isDisabled={camera.problem !== null}
        onShoot={shoot}
        onFile={pick}
      />
    </>
  );
};
