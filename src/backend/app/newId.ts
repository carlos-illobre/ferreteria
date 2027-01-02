// Row ids: UUID v7, made by the app (ADR-0022 §3). They start with the time, so ids sort by creation and
// keep the index compact, in SQLite and PostgreSQL alike. The ones of the same millisecond too: each goes some after the one before, so
// «the last one» is never a matter of luck.
import { randomBytes, randomInt } from "node:crypto";

// What the last one had after its instant.
let last: { at: number; fixed: Buffer; rest: number } | undefined;

const mostStep = 65_536;
const partsAt = (at: number): NonNullable<typeof last> => {
  // With its first bit at 0, there is room for a whole list in a millisecond.
  const fixed = randomBytes(4);
  if (last?.at === at) return { ...last, rest: last.rest + 1 + randomInt(mostStep) };
  return { at, fixed, rest: randomInt(2 ** 47) };
};

export const newId = (now: Date): string => {
  last = partsAt(now.getTime());
  const bytes = Buffer.alloc(16);
  bytes.writeUIntBE(last.at, 0, 6);
  bytes.writeUInt8(0x70 | (last.fixed.readUInt8(0) & 0x0f), 6);
  bytes.writeUInt8(last.fixed.readUInt8(1), 7);
  bytes.writeUInt8(0x80 | (last.fixed.readUInt8(2) & 0x3f), 8);
  bytes.writeUInt8(last.fixed.readUInt8(3), 9);
  bytes.writeUIntBE(last.rest, 10, 6);
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
