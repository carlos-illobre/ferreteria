// RF-GE-09, ADR-0034 §5: gives a reading up when nothing comes for too long, or when it takes too long in all (readingWaits).
import { readingWaits } from "./readingWaits";

export interface ReadingWatch {
  // Aborts when it is given up.
  signal: AbortSignal;
  // Something came: the silence is counted again.
  alive: () => void;
  // It was given up once it had begun to answer, seen live: a reading cut halfway, not one with no answer.
  isCut: () => boolean;
  stop: () => void;
}

export const watchReading = (isLive: boolean): ReadingWatch => {
  const giveUp = new AbortController();
  const after = (ms: number): NodeJS.Timeout => setTimeout(() => giveUp.abort(), ms);
  const whole = after(isLive ? readingWaits.liveMs : readingWaits.firstPieceMs);
  let silence = after(readingWaits.firstPieceMs);
  let hasBegun = false;
  return {
    signal: giveUp.signal,
    alive: () => {
      if (giveUp.signal.aborted) return;
      hasBegun = true;
      clearTimeout(silence);
      silence = after(readingWaits.betweenPiecesMs);
    },
    isCut: () => isLive && hasBegun && giveUp.signal.aborted,
    stop: () => {
      clearTimeout(whole);
      clearTimeout(silence);
    },
  };
};
