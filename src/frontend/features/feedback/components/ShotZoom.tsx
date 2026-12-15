// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Overlay } from "@lib/ui/index";
import { shotMorph } from "../shotMorph";
import { useFeedback } from "../useFeedback";
import { ShotDrawing } from "./ShotDrawing";
import styles from "./ShotGrid.module.css";

// A capture big, in a dialog (a sheet on the phone): feedback.html zoom.
export const ShotZoom = (): JSX.Element | null => {
  const store = useFeedback();
  const zoom = store.zoom.value;
  if (!zoom) return null;
  const name = zoom.report.shots[zoom.index] ?? "";
  const close = (): void => shotMorph.close(() => (store.zoom.value = null));
  return (
    <Overlay title={`Captura de «${name}»`} width={760} onClose={close}>
      <div class={styles.zoom} data-shot-zoom>
        <ShotDrawing name={name} index={zoom.index} size="zoom" />
      </div>
    </Overlay>
  );
};
