// CU-10 RF-VE-05 RF-GE-09: the words of the notebook page while it is read (domain/LiveReading/liveStage).
import { liveSaid, type LiveStage, liveText, type LiveWords } from "@domain/LiveReading/liveStage";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";

export const pageWords: LiveWords = { looking: "Mirando la hoja…", one: "venta" };

export const stageText = (stage: LiveStage): string => liveText(stage, pageWords);
export const stageSaid = (stage: LiveStage): string => liveSaid(stage, pageWords);

// What waits for it: the button that saves and the one of the photo.
export const waitForPage = (): string =>
  isUnread()
    ? "Esperá a que se guarde la foto."
    : "Esperá a que se termine de leer la hoja o tocá «Dejar de leer».";
