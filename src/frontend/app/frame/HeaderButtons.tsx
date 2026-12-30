// Always in the header: the eye, the report button and the sun and moon (docs/ux/lineamientos.md).
import type { JSX } from "preact";
import { useLayoutEffect, useMemo } from "preact/hooks";
import { useLocation } from "preact-iso";
import { windowsApart } from "@domain/WindowsApart/windowsApart";
import { imageSizes } from "@lib/image/imageSizes";
import { CircleButton, ThemeToggle } from "@modules/ui-kit/client/ui/index";
import { privacy } from "@lib/privacy/privacy";
import { showsSalaries } from "../showsSalaries";
import { createReportOpening } from "./createReportOpening";
import styles from "./HeaderButtons.module.css";

export interface HeaderButtonsProps {
  title: string;
}

const ReportDialog = windowsApart.of(
  () => import("./ReportDialog"),
  (file) => file.ReportDialog,
);

// Drawing the screen holds the page for a while: «Preparando…» is painted first, so it shows meanwhile.
const drawScreen = async (): Promise<Blob> => {
  await new Promise((painted) => requestAnimationFrame(() => setTimeout(painted)));
  const { captureScreen } = await import("@lib/image/captureScreen");
  return captureScreen(imageSizes.screenshot);
};

export const HeaderButtons = ({ title }: HeaderButtonsProps): JSX.Element => {
  // RF-EM-01, RF-EM-02, ADR-0038: the screen is drawn before the dialog opens over it.
  const opening = useMemo(() => createReportOpening(drawScreen, showsSalaries), []);
  useLayoutEffect(opening.onScreen, [useLocation().path]);
  const isPreparing = opening.isPreparing.value;
  const reporting = opening.reporting.value;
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
        onClick={() => void opening.open()}
      />
      <ThemeToggle />
      {reporting && (
        <ReportDialog
          from={title}
          screenShot={reporting.shot}
          hasSalaries={reporting.hasSalaries}
          onClose={opening.close}
        />
      )}
    </>
  );
};
