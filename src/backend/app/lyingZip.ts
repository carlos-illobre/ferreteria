// RNF-30: the tests' zips, written byte by byte so that their index and their headers may say what they like.
import { deflateRawSync } from "node:zlib";

interface Header {
  method: number;
  packed: number;
  unpacked: number;
  extra: Uint8Array;
}

export interface LyingEntry {
  content: Uint8Array;
  // What its own header calls it.
  name?: string;
  isStored?: boolean;
  // Bit 3 of the header's flags: the sizes were not known yet.
  isStreamed?: boolean;
  // What the index and the entry's own header say instead of the truth.
  index?: Partial<Header>;
  header?: Partial<Header>;
}

const uint = (value: number, size: 2 | 4): Buffer => {
  const bytes = Buffer.alloc(size);
  bytes.writeUIntLE(value, 0, size);
  return bytes;
};

// The extra field with a file's long sizes; half: only one of them.
export const longSizes = (packed: number, unpacked: number, isHalf = false): Uint8Array => {
  const sizes = Buffer.alloc(16);
  sizes.writeBigUInt64LE(BigInt(unpacked), 0);
  sizes.writeBigUInt64LE(BigInt(packed), 8);
  const kept = isHalf ? sizes.subarray(0, 8) : sizes;
  return Buffer.concat([uint(1, 2), uint(kept.length, 2), kept]);
};

// From the method to the lengths of the name and the extra field, as both headers have them.
const facts = ({ method, packed, unpacked, extra }: Header, nameLength: number): Buffer =>
  Buffer.concat([
    uint(method, 2),
    uint(0, 4),
    uint(0, 4),
    uint(packed, 4),
    uint(unpacked, 4),
    uint(nameLength, 2),
    uint(extra.length, 2),
  ]);

const packedOf = ({ content, isStored }: LyingEntry): { data: Uint8Array; truth: Header } => {
  const data = isStored ? content : deflateRawSync(content);
  const sizes = { packed: data.length, unpacked: content.length };
  return { data, truth: { method: isStored ? 0 : 8, ...sizes, extra: new Uint8Array() } };
};

export interface LyingEnd {
  // How many files it says it has, the first time.
  count?: number;
  // The end of the index, cut short by so many bytes.
  cut?: number;
}

// An entry's file, at that place of the zip, and its line of the index.
const written = (entry: LyingEntry, name: Buffer, offset: number): { file: Buffer; line: Buffer } => {
  const { data, truth } = packedOf(entry);
  const own = { ...truth, ...entry.header };
  const listed = { ...truth, ...entry.index };
  const flags = uint(entry.isStreamed ? 8 : 0, 2);
  const versions = [uint(20, 2), uint(20, 2)];
  const place = [uint(0, 2), uint(0, 2), uint(0, 2), uint(0, 4), uint(offset, 4)];
  return {
    file: Buffer.concat([
      uint(0x04034b50, 4),
      uint(20, 2),
      flags,
      facts(own, name.length),
      name,
      own.extra,
      data,
    ]),
    line: Buffer.concat([
      ...[uint(0x02014b50, 4), ...versions, flags, facts(listed, name.length)],
      ...[...place, name, listed.extra],
    ]),
  };
};

export const lyingZip = (
  entries: LyingEntry[],
  { count = entries.length, cut = 0 }: LyingEnd = {},
): Uint8Array => {
  let files = Buffer.alloc(0);
  let index = Buffer.alloc(0);
  entries.forEach((entry, at) => {
    const { file, line } = written(entry, Buffer.from(entry.name ?? `f${at}`), files.length);
    files = Buffer.concat([files, file]);
    index = Buffer.concat([index, line]);
  });
  const counts = [uint(0, 4), uint(count, 2), uint(entries.length, 2)];
  const end = Buffer.concat([
    ...[uint(0x06054b50, 4), ...counts],
    ...[uint(index.length, 4), uint(files.length, 4), uint(0, 2)],
  ]);
  return new Uint8Array(Buffer.concat([files, index, end.subarray(0, end.length - cut)]));
};
