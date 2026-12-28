// RNF-30, ADR-0043 §5: the files of a zip as its index lists them, each with what its own header says. Whoever unpacks it
// may believe one or the other, so a zip where they disagree is refused: what is measured is what will be read.
export interface ZipEntry {
  isStored: boolean;
  // Bytes as packed and once unpacked, as declared.
  packed: number;
  unpacked: number;
  // Where its bytes start.
  start: number;
}

interface Declared {
  method: number;
  packed: number;
  unpacked: number;
}

const refuse = (why: string): never => {
  throw new Error(why);
};

const expectSignature = (zip: DataView, at: number, signature: number): void => {
  if (zip.getUint32(at, true) !== signature) refuse("Not a zip this server reads.");
};

const zip64 = 0x0001;

// The extra field with a file's long sizes (some programs write it always), as SheetJS takes it: the last one, and a
// size of 0 there says nothing.
const longSizes = (zip: DataView, from: number, length: number): { packed: number; unpacked: number } => {
  let sizes = { packed: 0, unpacked: 0 };
  for (let at = from; at + 4 <= from + length; at += 4 + zip.getUint16(at + 2, true)) {
    if (zip.getUint16(at, true) !== zip64) continue;
    // Both or none: a half one is read in different ways.
    if (zip.getUint16(at + 2, true) < 16) return refuse("A zip with half of its long sizes.");
    sizes = {
      unpacked: Number(zip.getBigUint64(at + 4, true)),
      packed: Number(zip.getBigUint64(at + 12, true)),
    };
  }
  return sizes;
};

// at: where the method is; both headers have the sizes and the lengths in the same order after it.
const declaredAt = (zip: DataView, at: number, nameAt: number): Declared => {
  const long = longSizes(zip, nameAt + zip.getUint16(at + 18, true), zip.getUint16(at + 20, true));
  return {
    method: zip.getUint16(at, true),
    packed: long.packed || zip.getUint32(at + 10, true),
    unpacked: long.unpacked || zip.getUint32(at + 14, true),
  };
};

// A file written while its size was not known says 0 in its header (bit 3 of its flags).
const isSame = (own: number, listed: number, isUnknown: boolean): boolean =>
  own === listed || (isUnknown && own === 0);

const checkHeader = (zip: DataView, local: number, listed: Declared): void => {
  expectSignature(zip, local, 0x04034b50);
  const own = declaredAt(zip, local + 8, local + 30);
  const isUnknown = (zip.getUint16(local + 6, true) & 8) !== 0;
  const isAgreed =
    own.method === listed.method &&
    isSame(own.packed, listed.packed, isUnknown) &&
    isSame(own.unpacked, listed.unpacked, isUnknown);
  if (!isAgreed) refuse("A zip whose index and headers disagree.");
};

const entryAt = (zip: DataView, at: number): ZipEntry => {
  expectSignature(zip, at, 0x02014b50);
  const listed = declaredAt(zip, at + 10, at + 46);
  const local = zip.getUint32(at + 42, true);
  checkHeader(zip, local, listed);
  checkName(zip, local);
  return {
    isStored: listed.method === 0,
    packed: listed.packed,
    unpacked: listed.unpacked,
    start: local + 30 + zip.getUint16(local + 26, true) + zip.getUint16(local + 28, true),
  };
};

// What a Numbers file keeps its sheets in: packed again inside in a way of its own, so its real size cannot be measured
// here, and SheetJS would open it. As SheetJS looks for them, in any folder; the name it believes is the header's.
const checkName = (zip: DataView, local: number): void => {
  const bytes = new Uint8Array(zip.buffer, zip.byteOffset + local + 30, zip.getUint16(local + 26, true));
  const name = String.fromCharCode(...bytes).toLowerCase();
  if (/\.iwa|index\.zip/.test(name.replace(/[^a-z.]/g, ""))) refuse("A Numbers file, not an .xlsx.");
};

// The end of the index: the last signature there is, wherever it is; cut short, the zip is broken.
const endOf = (zip: DataView): number => {
  for (let at = zip.byteLength - 4; at >= Math.max(0, zip.byteLength - 65_557); at -= 1)
    if (zip.getUint32(at, true) === 0x06054b50) return at;
  return refuse("The zip has no end of its index.");
};

export const zipEntries = function* (zip: DataView): Generator<ZipEntry> {
  const end = endOf(zip);
  // How many there are is written twice.
  const count = zip.getUint16(end + 8, true);
  if (count !== zip.getUint16(end + 10, true)) refuse("A zip that does not say how many files it has.");
  let at = zip.getUint32(end + 16, true);
  for (let index = 0; index < count; index += 1) {
    yield entryAt(zip, at);
    at += 46 + zip.getUint16(at + 28, true) + zip.getUint16(at + 30, true) + zip.getUint16(at + 32, true);
  }
};
