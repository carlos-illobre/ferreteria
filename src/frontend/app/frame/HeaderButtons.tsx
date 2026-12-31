// Always in the header: the eye, the report button and the sun and moon (docs/ux/lineamientos.md).
import type { JSX } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { CircleButton, ThemeToggle } from "@modules/ui-kit/client/ui/index";
import { privacy } from "@lib/privacy/privacy";
import { reportOpening } from "./reportOpening";
import styles from "./HeaderButtons.module.css";

export interface HeaderButtonsProps {
  title: string;
}

export const HeaderButtons = ({ title }: HeaderButtonsProps): JSX.Element => {
  // RF-EM-01, RF-EM-02, ADR-0038: the screen is drawn before the report opens over it (ReportLayer).
  useLayoutEffect(() => void (reportOpening.from.value = title), [title]);
  const isPreparing = reportOpening.isPreparing.value;
  const isPrivate = privacy.isPrivate.value;
  return (
    <>
      <CircleButton
        icon={isPrivate ? "eye-off" : "eye"}
        label={isPrivate ? "Mostrar los importes" : "Ocultar los importes"}
        isPressed={isPrivate}
        data-shortcut="app.amounts"
        onClick={privacy.toggle}
      />
      <CircleButton
        icon="message-square-text"
        label={isPreparing ? "Preparando…" : "Reportar un error o una mejora"}
        isBusy={isPreparing}
        class={styles.report}
        onClick={() => void reportOpening.open()}
      />
      <ThemeToggle />
    </>
  );
};
