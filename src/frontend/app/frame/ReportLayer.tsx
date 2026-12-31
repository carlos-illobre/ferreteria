// CU-17 RF-EM-01 RF-EM-02: the open report, over any screen with the header.
import type { JSX } from "preact";
import { useLayoutEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { windowsApart } from "@domain/WindowsApart/windowsApart";
import { reportOpening } from "./reportOpening";

const ReportDialog = windowsApart.of(
  () => import("./ReportDialog"),
  (file) => file.ReportDialog,
);

export const ReportLayer = (): JSX.Element | null => {
  useLayoutEffect(reportOpening.onScreen, [useLocation().path]);
  // Out of the screens (the sign-in page), neither the open one nor the one being prepared.
  useLayoutEffect(() => reportOpening.close, []);
  const reporting = reportOpening.reporting.value;
  return (
    reporting && (
      <ReportDialog
        from={reportOpening.from.value}
        screenShot={reporting.shot}
        hasSalaries={reporting.hasSalaries}
        onClose={reportOpening.close}
      />
    )
  );
};
