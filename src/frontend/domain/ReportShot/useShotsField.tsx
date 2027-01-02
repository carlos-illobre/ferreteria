// CU-17 RF-EM-01 RF-EM-04 RF-EM-06
import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { windowsApart } from "@domain/WindowsApart/windowsApart";
import { Field } from "@modules/ui-kit/client/ui/index";
import type { OpenShot } from "./MarkShot";
import { type KeptShots, ReportShots } from "./ReportShots";
import type { ReportShotsState } from "./useReportShots";
import styles from "./ReportShots.module.css";

// Fetched when a capture is opened: few reports are drawn on.
const MarkShot = windowsApart.of(
  () => import("./MarkShot"),
  (file) => file.MarkShot,
);

export interface ShotsField {
  shots: ReportShotsState;
  isPhone: boolean;
  kept?: KeptShots;
}

// The captures, and the one opened big to mark it, over the report. Drawn again when the report changes to the phone's form or back: it is
// always the last window, and its drawing goes on.
export const useShotsField = ({ shots, isPhone, kept }: ShotsField): [JSX.Element, JSX.Element | null] => {
  const [open, setOpen] = useState<OpenShot | null>(null);
  const field = (
    <Field label="Capturas">
      <ReportShots
        kept={kept}
        shots={shots.shots}
        onAdd={shots.add}
        onRemove={shots.remove}
        onOpen={(shot, cameFrom) => setOpen({ shot, cameFrom, drawing: signal(shot.drawing) })}
      />
      {shots.shots.length > 0 && <p class={styles.hint}>Tocá una captura para agrandarla y marcarla.</p>}
    </Field>
  );
  const close = (): void => setOpen(null);
  const big = open && <MarkShot key={String(isPhone)} {...open} onMarked={shots.mark} onClose={close} />;
  return [field, big];
};
