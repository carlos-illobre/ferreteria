// RF-EM-01, RF-EM-02, ADR-0038: the report of the page, opened from the header; out of the frame, which is another one on the phone and on
// the computer: a phone or a tablet that turns keeps its report.
import { signal } from "@preact/signals";
import { imageSizes } from "@lib/image/imageSizes";
import { showsSalaries } from "../showsSalaries";
import { createReportOpening } from "./createReportOpening";

// Drawing the screen holds the page for a while: «Preparando…» is painted first, so it shows meanwhile.
const drawScreen = async (): Promise<Blob> => {
  await new Promise((painted) => requestAnimationFrame(() => setTimeout(painted)));
  const { captureScreen } = await import("@lib/image/captureScreen");
  return captureScreen(imageSizes.screenshot);
};

export const reportOpening = {
  ...createReportOpening(drawScreen, showsSalaries),
  // The title of the header: the screen it is reported from.
  from: signal(""),
};
