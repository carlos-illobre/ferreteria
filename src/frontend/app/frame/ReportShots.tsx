// The captures of a report: each opens big, to mark it (RF-EM-04), and has its «Quitar»; and «Sumar» to add another.
import type { JSX } from "preact";
import { ReportShot } from "@domain/ReportShot/ReportShot";
import { Icon, useFilePick } from "@modules/ui-kit/client/ui/index";
import type { Drawing } from "@modules/ui-kit/client/ui/MarkPicture/drawing";
import styles from "./ReportDialog.module.css";

// A capture about to be sent: its image on the device and where to show it from.
export interface DraftShot {
  id: string;
  name: string;
  // With its marks drawn in: what is sent.
  image: Blob;
  url: string;
  // Without them, and what was drawn, to go on with it.
  unmarked: Blob;
  drawing: Drawing;
}

export interface ReportShotsProps {
  // The first one is usually the screen the report comes from.
  shots: DraftShot[];
  // RF-EM-02: another image from the device (the phone offers its camera too).
  onAdd: (image: File) => void;
  onRemove: (shot: DraftShot) => void;
  // cameFrom: where the small one is.
  onOpen: (shot: DraftShot, cameFrom: DOMRect) => void;
}

export const ReportShots = ({ shots, onAdd, onRemove, onOpen }: ReportShotsProps): JSX.Element => {
  const pick = useFilePick({ accept: "image/*", onFile: onAdd });
  return (
    <div class={styles.shots}>
      {shots.map((shot, index) => (
        <div key={shot.id} class={styles.shotWrap}>
          <button
            type="button"
            class={styles.open}
            aria-label={`Agrandar y marcar la captura «${shot.name}»`}
            data-tip="Agrandar y marcar"
            onClick={({ currentTarget }) => onOpen(shot, currentTarget.getBoundingClientRect())}
          >
            <ReportShot name={shot.name} url={shot.url} index={index} />
          </button>
          <button
            type="button"
            class={styles.remove}
            aria-label="Quitar la captura"
            data-tip="Quitar"
            onClick={() => onRemove(shot)}
          >
            <Icon name="x" size="s" />
          </button>
        </div>
      ))}
      <button type="button" class={styles.add} onClick={pick.open}>
        <Icon name="image-plus" />
        <span>Sumar</span>
      </button>
      {pick.input}
    </div>
  );
};
