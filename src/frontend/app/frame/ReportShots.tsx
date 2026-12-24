// The captures of a report, each with its «Quitar», and «Sumar» to add another.
import type { JSX } from "preact";
import { ReportShot } from "@domain/ReportShot/ReportShot";
import { Icon, useFilePick } from "@modules/ui-kit/client/ui/index";
import styles from "./ReportDialog.module.css";

// A capture about to be sent: its image on the device and where to show it from.
export interface DraftShot {
  name: string;
  image: Blob;
  url: string;
}

export interface ReportShotsProps {
  // The first one is usually the screen the report comes from.
  shots: DraftShot[];
  // RF-EM-02: another image from the device (the phone offers its camera too).
  onAdd: (image: File) => void;
  onRemove: (shot: DraftShot) => void;
}

export const ReportShots = ({ shots, onAdd, onRemove }: ReportShotsProps): JSX.Element => {
  const pick = useFilePick({ accept: "image/*", onFile: onAdd });
  return (
    <div class={styles.shots}>
      {shots.map((shot, index) => (
        <div key={shot.url} class={styles.shotWrap}>
          <ReportShot name={shot.name} url={shot.url} index={index} />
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
