// CU-13 RF-CO-02
import type { JSX } from "preact";
import { Button, Card, Help, Icon } from "@lib/ui/index";
import { useReceive } from "../useReceive";
import { PhotoDesk } from "./PhotoDesk";
import text from "./receiveText.module.css";
import styles from "./PhotoCard.module.css";

// The photo taken, to enlarge it or take another (docs/ux/maqueta/desktop/receive .photo-card).
export const PhotoCard = (): JSX.Element => {
  const receive = useReceive();
  return (
    <Card class={styles.card}>
      <div class={styles.head}>
        <h2 class={`${text.section} ${styles.title}`}>La foto</h2>
        <span class={text.quieter}>{receive.data.photo.takenAt}</span>
        <Help title="La foto">
          Lo resaltado en la foto es lo que no se leyó claro. Tocá la foto para verla grande.
        </Help>
      </div>
      <PhotoDesk isZoomable />
      <div class={styles.foot}>
        <Button variant="plain" size="sm" onClick={() => (receive.isZoomed.value = true)}>
          <Icon name="zoom-in" size="s" />
          Ver grande
        </Button>
        <Button variant="plain" size="sm" onClick={receive.retake}>
          <Icon name="camera" size="s" />
          Sacar otra
        </Button>
      </div>
    </Card>
  );
};
