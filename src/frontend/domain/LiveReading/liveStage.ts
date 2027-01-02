// RF-GE-09, ADR-0034 §9: how the reading of a photo goes, for its strip, and what a screen reader hears.
import { countText } from "@modules/es-ar/shared/countText";
import { isUnread, SAVING_PHOTO } from "@domain/ReceiptUpload/aiSpend";
import type { ReadingStage } from "@shared/reading/types";

export type LiveStage =
  // Of the photo that already went out, in whole percents.
  // writing: of a document without lines.
  | { kind: "sending"; percent: number }
  | { kind: "looking" }
  | { kind: "writing" }
  | { kind: "reading"; count: number };

// How a document names itself and its lines: «Mirando la hoja…», «venta».
export interface LiveWords {
  looking: string;
  one: string;
  // Its plural, when it is not the word plus «s».
  many?: string;
}

export const notSent: LiveStage = { kind: "sending", percent: 0 };

export const liveStage = (stage: ReadingStage<unknown>): LiveStage => {
  if (stage.stage === "sending")
    return { kind: "sending", percent: Math.round((100 * stage.sent) / Math.max(1, stage.total)) };
  if (stage.stage === "element") return { kind: "reading", count: stage.count };
  return { kind: stage.stage === "writing" ? "writing" : "looking" };
};

export const linesText = (count: number, { one, many }: LiveWords): string =>
  countText(count, one, many ? { many } : {});

// With no AI chosen the photo only goes up (RF-GE-10).
export const liveText = (stage: LiveStage, words: LiveWords): string => {
  if (stage.kind === "sending") return isUnread() ? SAVING_PHOTO : "Subiendo la foto";
  if (stage.kind === "writing") return "Leyendo…";
  return stage.kind === "looking" ? words.looking : `Leyendo… ${linesText(stage.count, words)}`;
};

// Said out loud: the first one and then one of every five, never each.
const saidEvery = 5;
export const liveSaid = (stage: LiveStage, words: LiveWords): string => {
  if (stage.kind !== "reading") return liveText(stage, words);
  const said = Math.max(1, Math.floor(stage.count / saidEvery) * saidEvery);
  return `Van ${linesText(said, words)}`;
};
