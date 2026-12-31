// RF-GE-19 RF-GE-06 ADR-0035: the photo with this device's own camera: shoot, check it, or shoot again; on the
// computer a saved image also works (docs/ux/lineamientos.md, photo rule).
import type { ComponentChildren, JSX } from "preact";
import { useEffect } from "preact/hooks";
import type { ImageSize } from "@lib/image/imageSizes";
import { CameraView, ShutterRow } from "@modules/ui-kit/client/ui/index";
import { CameraBlocked } from "../CameraBlocked/CameraBlocked";
import type { CameraSample } from "../CameraSample/CameraSample";
import { useCamera } from "../CameraSample/useCamera";
import { usePhotoShot } from "./usePhotoShot";
import styles from "./PhotoWindow.module.css";

export interface OwnShotProps {
  name: string;
  hint: string;
  // A product's photo is shrunk here (ADR-0026 §1); null: whole.
  size: ImageSize | null;
  note?: ComponentChildren;
  // The simulated camera (mocks mode); null: the device's camera.
  sample: CameraSample | null;
  // The photo taken, once it is ready; null: none, or this camera is no longer the one in use.
  onShot: (photoUrl: string | null) => void;
  // A saved image is used as it is.
  onUse: (photoUrl: string) => void;
}

export const OwnShot = ({ name, hint, size, note, sample, onShot, onUse }: OwnShotProps): JSX.Element => {
  const camera = useCamera(sample, true);
  const { shots, photo, shoot, pick } = usePhotoShot({ sample, video: camera.video, size, onUse });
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
          <CameraView
            scene={camera.scene}
            live={camera.isLive ? camera : undefined}
            look="photo"
            hint={isTaken ? "¿Se ve bien? Si no, sacala de nuevo" : hint}
            isDone={isTaken}
            shot={shots}
          />
        </div>
      )}
      {note}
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
