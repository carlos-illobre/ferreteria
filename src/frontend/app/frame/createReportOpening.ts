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
  // Also the one being prepared.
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
  let turn = 0;
  const onScreen = (): void => {
    hasSalaries ||= showsSalaries();
  };
  const isTaken = (): boolean => isPreparing.value || reporting.value !== null;
  const open = async (): Promise<void> => {
    if (isTaken()) return;
    // RF-RS-45: not even drawn.
    hasSalaries = false;
    onScreen();
    if (hasSalaries) {
      reporting.value = { shot: null, hasSalaries: true };
      return;
    }
    isPreparing.value = true;
    const mine = turn;
    const shot = await capture().catch(() => null);
    if (mine !== turn) return;
    onScreen();
    isPreparing.value = false;
    reporting.value = { shot: hasSalaries ? null : shot, hasSalaries };
  };
  const close = (): void => {
    turn += 1;
    isPreparing.value = false;
    reporting.value = null;
  };
  return { isPreparing, reporting, open, close, onScreen };
};
