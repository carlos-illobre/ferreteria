// RNF-29, ADR-0043 §5: before an .xlsx is read, every file in its zip is really unpacked (the sizes a zip declares
// can lie), off the event loop and stopping at the limit, so a decompression bomb never reaches SheetJS. Throws on
// a zip over the limit or broken; readBook answers either as an unreadable sheet.
import { promisify } from "node:util";
import { inflateRaw } from "node:zlib";
import type { SheetLimits } from "./sheetLimits";

const inflate = promisify(inflateRaw);

interface Entry {
  isStored: boolean;
  compressed: number;
  local: number;
  next: number;
}

const expectSignature = (zip: DataView, at: number, signature: number): void => {
  if (zip.getUint32(at, true) !== signature) throw new Error("Not a zip this server reads.");
};

// The end of the central directory: in the last 64 KB (its comment is at most that long).
const endOf = (zip: DataView): number => {
  for (let at = zip.byteLength - 22; at >= Math.max(0, zip.byteLength - 65_557); at -= 1)
    if (zip.getUint32(at, true) === 0x06054b50) return at;
  throw new Error("The zip has no end of its central directory.");
};

const entryAt = (zip: DataView, at: number): Entry => {
  expectSignature(zip, at, 0x02014b50);
  const names = zip.getUint16(at + 28, true) + zip.getUint16(at + 30, true) + zip.getUint16(at + 32, true);
  return {
    isStored: zip.getUint16(at + 10, true) === 0,
    compressed: zip.getUint32(at + 20, true),
    local: zip.getUint32(at + 42, true),
    next: at + 46 + names,
  };
};

// How many bytes the entry unpacks to, given the bytes still allowed: stored as is, or deflated (zlib stops and
// fails past the limit, so it never holds more than that).
const unpackedSize = async (zip: DataView, entry: Entry, allowed: number): Promise<number> => {
  expectSignature(zip, entry.local, 0x04034b50);
  const start =
    entry.local + 30 + zip.getUint16(entry.local + 26, true) + zip.getUint16(entry.local + 28, true);
  const data = new Uint8Array(zip.buffer, zip.byteOffset, zip.byteLength).subarray(
    start,
    start + entry.compressed,
  );
  if (entry.isStored) return data.byteLength;
  return (await inflate(data, { maxOutputLength: allowed + 1 })).byteLength;
};

export const checkZipSize = async (bytes: Uint8Array, limits: SheetLimits): Promise<void> => {
  const zip = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = endOf(zip);
  const limit = Math.min(limits.unzippedBytes, bytes.byteLength * limits.unzippedRatio);
  let [at, total] = [zip.getUint32(end + 16, true), 0];
  for (let count = zip.getUint16(end + 10, true); count > 0; count -= 1) {
    const entry = entryAt(zip, at);
    total += await unpackedSize(zip, entry, limit - total);
    if (total > limit) throw new Error("The zip unpacks past the limit.");
    at = entry.next;
  }
};
