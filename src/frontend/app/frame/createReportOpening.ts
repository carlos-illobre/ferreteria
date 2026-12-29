// RF-EM-01 RF-EM-02 ADR-0038: opening a report from the header, the screen's capture first; of a screen with salaries, no capture, and it
// says so.
import { signal, type Signal } from "@preact/signals";

export interface Reporting {
  shot: Blob | null;
  hasSalaries: boolean;
}

export interface ReportOpening {
  // While the screen is drawn: the button shows «Preparando…» and further taps are ignored.
  isPreparing: Signal<boolean>;
  // The open dialog's capture (null if the screen could not be drawn, or shows salaries); null while no dialog is open.
  reporting: Signal<Reporting | null>;
  open: () => Promise<void>;
  close: () => void;
  // Another screen is on sight.
  onScreen: () => void;
}

// Drawing the screen may take seconds on a busy device, and the dialog must not be in it: it opens after.
export const createReportOpening = (
  capture: () => Promise<Blob>,
  showsSalaries: () => boolean,
): ReportOpening => {
  const isPreparing = signal(false);
  const reporting = signal<Reporting | null>(null);
  // Whoever tapped goes on meanwhile: what they open may be in the picture (RF-RS-45).
  let hasSalaries = false;
  const onScreen = (): void => {
    hasSalaries ||= showsSalaries();
  };
  const open = async (): Promise<void> => {
    if (isPreparing.value || reporting.value) return;
    // RF-RS-45: not even drawn.
    hasSalaries = false;
    onScreen();
    if (hasSalaries) {
      reporting.value = { shot: null, hasSalaries: true };
      return;
    }
    isPreparing.value = true;
    const shot = await capture().catch(() => null);
    onScreen();
    isPreparing.value = false;
    reporting.value = { shot: hasSalaries ? null : shot, hasSalaries };
  };
  return { isPreparing, reporting, open, close: () => (reporting.value = null), onScreen };
};
