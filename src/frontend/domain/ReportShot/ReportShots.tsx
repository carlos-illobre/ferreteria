// The captures of a report: each new one opens big, to mark it (RF-EM-04), and has its «Quitar»; and «Sumar» to add another,
// while there is room. RF-EM-06: those a report already has come first, only to take out.
import type { ComponentChildren, JSX } from "preact";
import { Icon, useFilePick } from "@modules/ui-kit/client/ui/index";
import type { Drawing } from "@modules/ui-kit/client/ui/MarkPicture/drawing";
import type { ReportCapture } from "@shared/feedback/types";
import { securityLimits } from "@shared/security/securityLimits";
import { ReportShot } from "./ReportShot";
import styles from "./ReportShots.module.css";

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

export interface KeptShots {
  shots: readonly ReportCapture[];
  onRemove: (shot: ReportCapture) => void;
}

export interface ReportShotsProps {
  kept?: KeptShots | undefined;
  // The first one is usually the screen the report comes from.
  shots: DraftShot[];
  // RF-EM-02: another image from the device (the phone offers its camera too).
  onAdd: (image: File) => void;
  onRemove: (shot: DraftShot) => void;
  // cameFrom: where the small one is.
  onOpen: (shot: DraftShot, cameFrom: DOMRect) => void;
}

const Shot = (props: { children: ComponentChildren; onRemove: () => void }): JSX.Element => (
  <div class={styles.shotWrap}>
    {props.children}
    <button
      type="button"
      class={styles.remove}
      aria-label="Quitar la captura"
      data-tip="Quitar"
      onClick={props.onRemove}
    >
      <Icon name="x" size="s" />
    </button>
  </div>
);

const noneKept: KeptShots = { shots: [], onRemove: () => undefined };

export const ReportShots = (props: ReportShotsProps): JSX.Element => {
  const { kept = noneKept, shots, onAdd, onRemove, onOpen } = props;
  const pick = useFilePick({ accept: "image/*", onFile: onAdd });
  const hasRoom = kept.shots.length + shots.length < securityLimits.capturesPerReport;
  return (
    <div class={styles.shots}>
      {kept.shots.map((shot, index) => (
        <Shot key={shot.url ?? shot.name} onRemove={() => kept.onRemove(shot)}>
          <ReportShot name={shot.name} url={shot.url} index={index} />
        </Shot>
      ))}
      {shots.map((shot, index) => (
        <Shot key={shot.id} onRemove={() => onRemove(shot)}>
          <button
            type="button"
            class={styles.open}
            aria-label={`Agrandar y marcar la captura «${shot.name}»`}
            data-tip="Agrandar y marcar"
            onClick={({ currentTarget }) => onOpen(shot, currentTarget.getBoundingClientRect())}
          >
            <ReportShot name={shot.name} url={shot.url} index={kept.shots.length + index} />
          </button>
        </Shot>
      ))}
      {hasRoom && (
        <button type="button" class={styles.add} onClick={pick.open}>
          <Icon name="image-plus" />
          <span>Sumar</span>
        </button>
      )}
      {pick.input}
    </div>
  );
};
