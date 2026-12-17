// CU-13 RF-CO-02
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useReceive } from "../useReceive";
import { Paper } from "./Paper";
import styles from "./Paper.module.css";

export interface PhotoDeskProps {
  // A tap enlarges it (the «?» of «La foto» says so).
  isZoomable?: boolean;
}

// The photo taken, by an address of its own that goes with it.
const Shot = ({ photo, isReading }: { photo: Blob | null; isReading: boolean }): JSX.Element => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!photo) return undefined;
    const own = URL.createObjectURL(photo);
    setUrl(own);
    return () => URL.revokeObjectURL(own);
  }, [photo]);
  return (
    <div class={styles.shot}>
      {url && <img src={url} alt="La foto del remito" />}
      {isReading && <div class={styles.scanline} />}
    </div>
  );
};

// The photo of the delivery note on its grey desk (in mocks mode, the simulated paper).
export const PhotoDesk = ({ isZoomable }: PhotoDeskProps): JSX.Element => {
  const receive = useReceive();
  const isReading = receive.step.value === "reading";
  return (
    <div
      class={`${styles.desk} ${isZoomable ? styles.isZoomable : ""}`}
      onClick={isZoomable ? () => (receive.isZoomed.value = true) : undefined}
    >
      {receive.paper ? (
        <Paper photo={receive.paper} isReading={isReading} />
      ) : (
        <Shot photo={receive.photo.value} isReading={isReading} />
      )}
    </div>
  );
};
