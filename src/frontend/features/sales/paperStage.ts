// CU-10 RF-VE-05 RF-GE-09, ADR-0034 §9: how the reading of the notebook page goes, for its strip, and what a screen reader hears.
import { countText } from "@modules/es-ar/shared/countText";
import { isUnread, SAVING_PHOTO } from "@domain/ReceiptUpload/aiSpend";
import type { ReadingStage } from "@shared/reading/types";

export type PaperStage =
  // Of the photo that already went out, in whole percents.
  { kind: "sending"; percent: number } | { kind: "looking" } | { kind: "reading"; count: number };

export const paperStage = (stage: ReadingStage<unknown>): PaperStage => {
  if (stage.stage === "sending")
    return { kind: "sending", percent: Math.round((100 * stage.sent) / Math.max(1, stage.total)) };
  return stage.stage === "element" ? { kind: "reading", count: stage.count } : { kind: "looking" };
};

// With no AI chosen the photo only goes up (RF-GE-10).
export const stageText = (stage: PaperStage): string => {
  if (stage.kind === "sending") return isUnread() ? SAVING_PHOTO : "Subiendo la foto";
  return stage.kind === "looking" ? "Mirando la hoja…" : `Leyendo… ${countText(stage.count, "venta")}`;
};

// What waits for it: the button that saves and the one of the photo.
export const waitForPage = (): string =>
  isUnread()
    ? "Esperá a que se guarde la foto."
    : "Esperá a que se termine de leer la hoja o tocá «Dejar de leer».";

// Said out loud: the first one and then one of every five, never each.
const saidEvery = 5;
export const stageSaid = (stage: PaperStage): string => {
  if (stage.kind !== "reading") return stageText(stage);
  const said = Math.max(1, Math.floor(stage.count / saidEvery) * saidEvery);
  return `Van ${countText(said, "venta")}`;
};
