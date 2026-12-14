import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { CircleButton, ThemeToggle } from "@lib/ui/index";
import { privacy } from "@lib/privacy/privacy";
import { ReportDialog } from "./ReportDialog";
import styles from "./HeaderButtons.module.css";

export interface HeaderButtonsProps {
  title: string;
}

// Always in the header: the eye, the report button and the sun and moon (docs/ux/lineamientos.md).
export const HeaderButtons = ({ title }: HeaderButtonsProps): JSX.Element => {
  const [isReporting, setIsReporting] = useState(false);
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
        onClick={() => setIsReporting(true)}
      />
      <ThemeToggle />
      {isReporting && <ReportDialog from={title} onClose={() => setIsReporting(false)} />}
    </>
  );
};
