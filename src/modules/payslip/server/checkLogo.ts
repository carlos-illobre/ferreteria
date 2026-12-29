// RF-RS-07 RNF-30 ADR-0061 §6: whether a logo is the PNG the device draws, before anything opens it: its signature, its weight,
// the size it declares, every piece whole, and inside exactly the pixels it declares, never more.
import { crc32, inflateSync } from "node:zlib";

export type LogoProblem = "notPng" | "tooHeavy" | "tooBig" | "broken";

const maxBytes = 300 * 1024;
const maxSide = 600;
const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// Eight bits a channel, not interlaced: RGB or RGBA, what a canvas writes.
const channelsByColor = new Map([
  [2, 3],
  [6, 4],
]);

interface Chunk {
  type: string;
  data: Buffer;
}

// The piece that starts there: length, type, data and checksum; null when it is cut or changed.
const readChunk = (png: Buffer, at: number): Chunk | null => {
  const end = at + 8 + (at + 12 > png.length ? png.length : png.readUInt32BE(at));
  if (end + 4 > png.length || crc32(png.subarray(at + 4, end)) !== png.readUInt32BE(end)) return null;
  return { type: png.toString("latin1", at + 4, at + 8), data: png.subarray(at + 8, end) };
};

const readChunks = (png: Buffer): Chunk[] | null => {
  const chunks: Chunk[] = [];
  let at = signature.length;
  while (at < png.length) {
    const chunk = readChunk(png, at);
    if (!chunk) return null;
    chunks.push(chunk);
    at += 12 + chunk.data.length;
  }
  return chunks;
};

interface Header {
  width: number;
  height: number;
  channels: number;
}

const headerBytes = 13;

// After the size: depth, colour, and three that are always zero (compression, filter and interlace).
const readChannels = (data: Buffer): number | undefined => {
  const [depth, color, ...rest] = data.subarray(8);
  const isKnown = depth === 8 && rest.every((byte) => byte === 0);
  return isKnown ? channelsByColor.get(Number(color)) : undefined;
};

const readHeader = ({ type, data }: Chunk): Header | null => {
  const channels = type === "IHDR" && data.length === headerBytes ? readChannels(data) : undefined;
  return channels ? { width: data.readUInt32BE(0), height: data.readUInt32BE(4), channels } : null;
};

interface Inflated {
  buffer: Buffer;
  engine: { bytesWritten: number };
}

const isSideAllowed = (side: number): boolean => side > 0 && side <= maxSide;

const hasItsPixels = (chunks: readonly Chunk[], { width, height, channels }: Header): boolean => {
  const packed = Buffer.concat(chunks.filter(({ type }) => type === "IDAT").map(({ data }) => data));
  const size = height * (1 + width * channels);
  try {
    // With what it read: nothing may be left after the image.
    const { buffer, engine } = inflateSync(packed, {
      maxOutputLength: size,
      info: true,
    }) as unknown as Inflated;
    return buffer.length === size && engine.bytesWritten === packed.length;
  } catch {
    return false;
  }
};

// What a canvas writes besides the pixels, each with its only size: nothing else fits a text or a photo's data.
const extraBytes = new Map([
  ["sRGB", 1],
  ["gAMA", 4],
  ["pHYs", 9],
]);
// Each once: repeated, they would carry something.
const areExpected = (chunks: readonly Chunk[]): boolean => {
  const extras = chunks.filter(({ type }) => type !== "IDAT");
  const isOnce = new Set(extras.map(({ type }) => type)).size === extras.length;
  return isOnce && extras.every(({ type, data }) => extraBytes.get(type) === data.length);
};

// After its header, what is expected and an empty end, once.
const isWhole = ([, ...rest]: readonly Chunk[], header: Header): boolean => {
  const last = rest.pop();
  const isEnd = last?.type === "IEND" && last.data.length === 0;
  return isEnd && areExpected(rest) && hasItsPixels(rest, header);
};

const checkInside = (chunks: readonly Chunk[]): LogoProblem | null => {
  const [header] = chunks.slice(0, 1).map(readHeader);
  if (!header) return "broken";
  if (![header.width, header.height].every(isSideAllowed)) return "tooBig";
  return isWhole(chunks, header) ? null : "broken";
};

export const checkLogo = (bytes: Uint8Array): LogoProblem | null => {
  if (bytes.length > maxBytes) return "tooHeavy";
  const png = Buffer.from(bytes);
  if (!png.subarray(0, signature.length).equals(signature)) return "notPng";
  const chunks = readChunks(png);
  return chunks ? checkInside(chunks) : "broken";
};
