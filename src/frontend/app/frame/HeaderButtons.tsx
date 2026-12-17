import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { captureScreen } from "@lib/image/captureScreen";
import { imageSizes } from "@lib/image/imageSizes";
import { CircleButton, ThemeToggle } from "@lib/ui/index";
import { privacy } from "@lib/privacy/privacy";
import { ReportDialog } from "./ReportDialog";
import styles from "./HeaderButtons.module.css";

export interface HeaderButtonsProps {
  title: string;
}

// Always in the header: the eye, the report button and the sun and moon (docs/ux/lineamientos.md).
export const HeaderButtons = ({ title }: HeaderButtonsProps): JSX.Element => {
  // RF-EM-02, ADR-0038: the screen is drawn before the dialog opens over it; null if it could not be.
  const [reporting, setReporting] = useState<{ shot: Blob | null } | null>(null);
  const report = async (): Promise<void> =>
    setReporting({ shot: await captureScreen(imageSizes.screenshot).catch(() => null) });
  const isPrivate = privacy.isPrivate.value;
  return (
    <>
      <CircleButton
        icon={isPrivate ? "eye-off" : "eye"}
        label={isPrivate ? "Mostrar los importes" : "Ocultar los importes"}
        isPressed={isPrivate}
        onClick={privacy.toggle}
      />
      <CircleButton
        icon="message-square-text"
        label="Reportar un error o una mejora"
        class={styles.report}
        onClick={() => void report()}
      />
      <ThemeToggle />
      {reporting && (
        <ReportDialog from={title} screenShot={reporting.shot} onClose={() => setReporting(null)} />
      )}
    </>
  );
};
