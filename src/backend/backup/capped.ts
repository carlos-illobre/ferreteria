// Fails a decompression once it passes the limit, so no more than that reaches the disk (ADR-0048 §10, §12).
import { Transform } from "node:stream";

export const capped = (limit: number): Transform => {
  let total = 0;
  return new Transform({
    transform(chunk: Buffer, _, done): void {
      total += chunk.length;
      done(total > limit ? new Error("The copy decompresses past its size.") : null, chunk);
    },
  });
};
