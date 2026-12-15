// CU-13 RF-CO-02
import type { JSX } from "preact";
import { useReceive } from "../useReceive";
import { Paper } from "./Paper";
import styles from "./Paper.module.css";

export interface PhotoDeskProps {
  // A tap enlarges it (the «?» of «La foto» says so).
  isZoomable?: boolean;
}

// The photo of the delivery note on its grey desk.
export const PhotoDesk = ({ isZoomable }: PhotoDeskProps): JSX.Element => {
  const receive = useReceive();
  return (
    <div
      class={`${styles.desk} ${isZoomable ? styles.isZoomable : ""}`}
      onClick={isZoomable ? () => (receive.isZoomed.value = true) : undefined}
    >
      <Paper photo={receive.data.photo} isReading={receive.step.value === "reading"} />
    </div>
  );
};
