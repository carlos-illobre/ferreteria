// ADR-0067 §5: what the second program read of the last file, kept some minutes: each answer of a person reads the sheet again, and a file's name is
// the hash of what it has. A failure is not kept: the next time it may not fail.
import type { OtherReading } from "./otherReading";

const keptMs = 5 * 60_000;
let last: { hash: string; reading: OtherReading; timer: NodeJS.Timeout } | null = null;

const keep = (hash: string, reading: OtherReading): void => {
  if (last) clearTimeout(last.timer);
  last = { hash, reading, timer: setTimeout(() => (last = null), keptMs).unref() };
};

export const keptReading = async (hash: string, read: () => Promise<OtherReading>): Promise<OtherReading> => {
  if (last?.hash === hash) return last.reading;
  const reading = await read();
  if (reading.kind === "read") keep(hash, reading);
  return reading;
};
