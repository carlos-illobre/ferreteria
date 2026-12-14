// RF-VE-01 RF-IN-11 (generic viewfinder)
import type { JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { isMotionReduced } from "../../motion/isMotionReduced";
import styles from "./CameraView.module.css";

export interface CameraViewProps {
  // What the camera shows, as SVG markup: a drawing stands for the live image until the real camera.
  scene: string;
  hint: string;
  // A photo frames the whole object; a barcode, a band with the line that sweeps it.
  look: "photo" | "barcode";
  // Taken (photo) or read (barcode).
  isDone: boolean;
  // Each change fires the flash of a shot.
  shot?: number;
}

const FLASH: Keyframe[] = [{ opacity: 0.9 }, { opacity: 0 }];

// The camera's viewfinder (docs/ux/maqueta/fb.css «La cámara» and «Escanear»).
export const CameraView = ({ scene, hint, look, isDone, shot = 0 }: CameraViewProps): JSX.Element => {
  const flash = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (shot && !isMotionReduced()) flash.current?.animate(FLASH, { duration: 420, easing: "ease-out" });
  }, [shot]);
  const isBarcode = look === "barcode";
  return (
    <div class={`${styles.cam} ${isBarcode ? styles.barcode : ""} ${isDone ? styles.isDone : ""}`}>
      <div class={styles.obj} dangerouslySetInnerHTML={{ __html: scene }} />
      <span class={styles.frame} />
      {isBarcode && <span class={styles.line} />}
      <span class={styles.hint}>{hint}</span>
      <span ref={flash} class={styles.flash} />
    </div>
  );
};
