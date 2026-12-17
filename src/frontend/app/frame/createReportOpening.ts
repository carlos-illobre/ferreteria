// RF-EM-01 RF-EM-02 ADR-0038: opening a report from the header, the screen's capture first.
import { signal, type Signal } from "@preact/signals";

export interface ReportOpening {
  // While the screen is drawn: the button shows «Preparando…» and further taps are ignored.
  isPreparing: Signal<boolean>;
  // The open dialog's capture (null if the screen could not be drawn); null while no dialog is open.
  reporting: Signal<{ shot: Blob | null } | null>;
  open: () => Promise<void>;
  close: () => void;
}

// Drawing the screen may take seconds on a busy device, and the dialog must not be in it: it opens after.
export const createReportOpening = (capture: () => Promise<Blob>): ReportOpening => {
  const isPreparing = signal(false);
  const reporting = signal<{ shot: Blob | null } | null>(null);
  const open = async (): Promise<void> => {
    if (isPreparing.value || reporting.value) return;
    isPreparing.value = true;
    const shot = await capture().catch(() => null);
    isPreparing.value = false;
    reporting.value = { shot };
  };
  return { isPreparing, reporting, open, close: () => (reporting.value = null) };
};
