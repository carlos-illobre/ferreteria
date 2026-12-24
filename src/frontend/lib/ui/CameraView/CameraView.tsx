// RF-VE-01 RF-IN-11 ADR-0035 (generic viewfinder)
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";
import type { CameraLive } from "./useCameraStream";
import styles from "./CameraView.module.css";

export interface CameraViewProps {
  // What a simulated camera shows, as SVG markup (mocks); ignored when `live` is given.
  scene: string;
  // The device's camera, in place of the scene (ADR-0035).
  live?: CameraLive | undefined;
  hint: string;
  // A photo frames the whole object; a barcode, a band with the line that sweeps it.
  look: "photo" | "barcode";
  // Taken (photo) or read (barcode).
  isDone: boolean;
  // Each change fires the flash of a shot.
  shot?: number;
}

const FLASH: Keyframe[] = [{ opacity: 0.9 }, { opacity: 0 }];

// The live image; black until the camera opens.
const LiveVideo = ({ stream, video }: CameraLive): JSX.Element => {
  useLayoutEffect(() => {
    if (video.current) video.current.srcObject = stream;
  }, [stream, video]);
  return <video ref={video} class={styles.video} autoPlay muted playsInline />;
};

// What is in front of the camera: the device's live image, or the simulated scene.
const Subject = ({ scene, live }: Pick<CameraViewProps, "scene" | "live">): JSX.Element =>
  live ? <LiveVideo {...live} /> : <div class={styles.obj} dangerouslySetInnerHTML={{ __html: scene }} />;

// The camera's viewfinder.
export const CameraView = ({ scene, live, hint, look, isDone, shot = 0 }: CameraViewProps): JSX.Element => {
  const flash = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (shot && !isMotionReduced()) flash.current?.animate(FLASH, { duration: 420, easing: "ease-out" });
  }, [shot]);
  const isBarcode = look === "barcode";
  return (
    <div class={`${styles.cam} ${isBarcode ? styles.barcode : ""} ${isDone ? styles.isDone : ""}`}>
      <Subject scene={scene} live={live} />
      <span class={styles.frame} />
      {isBarcode && <span class={styles.line} />}
      <span class={styles.hint}>{hint}</span>
      <span ref={flash} class={styles.flash} />
    </div>
  );
};
