// RNF-30, ADR-0043 §5: before an .xlsx is read, every file in its zip is really unpacked (the sizes a zip declares
// can lie), off the event loop and stopping at the limit, so a decompression bomb never reaches SheetJS. Throws on
// a zip over the limit, broken or whose parts disagree (zipEntries); readBook answers any as an unreadable sheet.
import { promisify } from "node:util";
import { inflateRaw } from "node:zlib";
import type { SheetLimits } from "./sheetLimits";
import { zipEntries, type ZipEntry } from "./zipEntries";

const inflate = promisify(inflateRaw);

// How many bytes the entry unpacks to, given the bytes still allowed: stored as is, or deflated (zlib stops and
// fails past the limit, so it never holds more than that). It has to be what it declares.
const unpackedSize = async (zip: Uint8Array, entry: ZipEntry, allowed: number): Promise<number> => {
  const data = zip.subarray(entry.start, entry.start + entry.packed);
  const size = entry.isStored
    ? data.byteLength
    : (await inflate(data, { maxOutputLength: allowed + 1 })).byteLength;
  if (size !== entry.unpacked) throw new Error("A file of the zip is not of the size it declares.");
  return size;
};

export const checkZipSize = async (bytes: Uint8Array, limits: SheetLimits): Promise<void> => {
  const limit = Math.min(limits.unzippedBytes, bytes.byteLength * limits.unzippedRatio);
  let total = 0;
  for (const entry of zipEntries(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength))) {
    total += await unpackedSize(bytes, entry, limit - total);
    if (total > limit) throw new Error("The zip unpacks past the limit.");
  }
};
