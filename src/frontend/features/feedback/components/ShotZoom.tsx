// CU-17 RF-EM-03
import type { JSX } from "preact";
import { Overlay } from "@modules/ui-kit/client/ui/index";
import { ReportShot } from "@domain/ReportShot/ReportShot";
import { useFeedback } from "../useFeedback";
import styles from "./ShotGrid.module.css";

// A capture big, in a dialog (a sheet on the phone).
export const ShotZoom = (): JSX.Element | null => {
  const store = useFeedback();
  const zoom = store.zoom.value;
  if (!zoom) return null;
  const { name, url } = zoom.report.shots[zoom.index] ?? { name: "", url: null };
  const close = (): void => {
    store.zoom.value = null;
  };
  return (
    <Overlay title={`Captura de «${name}»`} width={760} onClose={close}>
      <div class={styles.zoom} data-shot-zoom>
        <ReportShot name={name} url={url} index={zoom.index} isBig />
      </div>
    </Overlay>
  );
};
