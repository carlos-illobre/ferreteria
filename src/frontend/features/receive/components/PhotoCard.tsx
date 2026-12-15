// CU-13 RF-CO-02
import type { JSX } from "preact";
import { Button, Card, Help } from "@lib/ui/index";
import text from "@lib/theme/text.module.css";
import { useReceive } from "../useReceive";
import { PhotoDesk } from "./PhotoDesk";
import styles from "./PhotoCard.module.css";

// The photo taken, to enlarge it or take another (docs/ux/maqueta/desktop/receive .photo-card).
export const PhotoCard = (): JSX.Element => {
  const receive = useReceive();
  const head = (
    <>
      <h2 class={`${text.section} ${styles.title}`}>La foto</h2>
      <span class={text.quieter}>{receive.data.photo.takenAt}</span>
      <Help title="La foto">
        Lo resaltado en la foto es lo que no se leyó claro. Tocá la foto para verla grande.
      </Help>
    </>
  );
  return (
    <Card head={head} isHeadTight isFill isPop>
      <PhotoDesk isZoomable />
      <div class={styles.foot}>
        <Button variant="plain" size="sm" icon="zoom-in" onClick={() => (receive.isZoomed.value = true)}>
          Ver grande
        </Button>
        <Button variant="plain" size="sm" icon="camera" onClick={receive.retake}>
          Sacar otra
        </Button>
      </div>
    </Card>
  );
};
