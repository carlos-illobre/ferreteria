// RF-GE-09, ADR-0034 §5: how long a reading is waited for.
import { liveReadingWaits } from "@shared/reading/liveReadingWaits";

export const readingWaits = {
  // Until the provider says anything. Also the whole wait of a reading nobody sees live: with nothing on the screen but
  // «Leyendo…», longer looks broken.
  firstPieceMs: 30_000,
  // Between two signs of life: Anthropic's «ping» may take 30 s to come, and asks to wait longer than that.
  betweenPiecesMs: 35_000,
  // The whole reading seen live, line by line.
  liveMs: liveReadingWaits.wholeMs,
};
