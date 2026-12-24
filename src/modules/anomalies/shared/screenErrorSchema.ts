// What the screen sends of an unexpected error (ADR-0052 §5, RF-AN-05, RNF-30): every text, number and list bounded,
// and nothing else (an extra field is refused). The message comes already through redactText; the server passes it
// again. The screen, the files and the version accept only what a declared route, a script's path and a build have:
// no digits in the screen (an id), no spaces.
import * as v from "valibot";

const text = (max: number) => v.pipe(v.string(), v.maxLength(max));
const position = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10_000_000));

export const errorFrameSchema = v.strictObject({
  file: v.pipe(text(120), v.regex(/^(?:[\w.~-]*\/)*[\w.~-]+\.[cm]?[jt]sx?$/)),
  fn: text(80),
  line: position,
  column: position,
});

export const screenErrorSchema = v.strictObject({
  name: text(60),
  message: text(300),
  // The screen's route as it is declared (/product/:id), never the address with its ids.
  screen: v.pipe(text(80), v.regex(/^\/[a-z/:-]*$/i)),
  frames: v.pipe(v.array(errorFrameSchema), v.maxLength(10)),
  version: v.pipe(text(40), v.regex(/^[\w.-]+$/)),
  cause: v.picklist(["error", "rejection"]),
});

export type ErrorFrame = v.InferOutput<typeof errorFrameSchema>;
export type ScreenErrorReport = v.InferOutput<typeof screenErrorSchema>;
