// RF-RS-07 ADR-0061 §6: any image as the small PNG a receipt carries, in base64: up to 600 px and the 70 KB that fit in a common request,
// smaller until it fits, and only with the pieces that draw it (no text, no data of a photo).
const sides = [600, 420, 300, 200, 120];
const most = 70_000;
const kept = new Set(["IHDR", "IDAT", "IEND"]);

const drawn = async (bitmap: ImageBitmap, side: number): Promise<Uint8Array> => {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const size = (length: number): number => Math.max(1, Math.round(length * scale));
  const canvas = new OffscreenCanvas(size(bitmap.width), size(bitmap.height));
  const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
};

// Each piece: its length (4 bytes), its name (4), what it has, and a sum (4); after a signature of 8.
const onlyDrawing = (png: Uint8Array): Uint8Array => {
  const view = new DataView(png.buffer);
  const pieces = [png.slice(0, 8)];
  for (let at = 8; at < png.length;) {
    const end = at + 12 + view.getUint32(at);
    if (kept.has(String.fromCharCode(...png.slice(at + 4, at + 8)))) pieces.push(png.slice(at, end));
    at = end;
  }
  return Uint8Array.from(pieces.flatMap((piece) => [...piece]));
};

const base64 = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));

const firstThatFits = async (bitmap: ImageBitmap): Promise<string> => {
  for (const side of sides) {
    const png = onlyDrawing(await drawn(bitmap, side));
    if (png.length <= most) return base64(png);
  }
  throw new Error("The image does not fit.");
};

export const smallPng = async (image: Blob): Promise<string> => {
  const bitmap = await createImageBitmap(image);
  return firstThatFits(bitmap).finally(() => bitmap.close());
};
