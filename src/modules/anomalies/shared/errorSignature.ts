// Where an unexpected error failed, so the same error is one anomaly that counts (ADR-0052 §4, §5, RF-AN-05). On the
// screen: the screen, the error's name and its message with the numbers as «#»; no frames, since the screens are
// minified and their positions change with each version. On the server: where (the declared route or the task), the
// error's name and the functions of its first 3 own frames, without lines. The screen and the server build the same
// text from the same report; the server keeps it hashed (errorKey).
import type { ScreenErrorReport } from "./screenErrorSchema";

export const screenSignature = ({
  screen,
  name,
  message,
}: Pick<ScreenErrorReport, "screen" | "name" | "message">): string =>
  [screen, name, message.replace(/\d+/g, "#")].join("|");

export const serverSignature = (where: string, name: string, functions: readonly string[]): string =>
  [where, name, ...functions.slice(0, 3)].join("|");
