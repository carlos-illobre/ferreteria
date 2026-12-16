// Shrinks a photo or capture on the device and encodes it as WebP before it is uploaded (ADR-0026 §1): it
// uploads 10–20 times fewer bytes over the phone's data and the server needs no image library. Never
// enlarges; the browser applies the photo's EXIF rotation when it decodes it.
import type { ImageSize } from "./imageSizes";

export const shrinkImage = async (image: Blob, { maxSide, quality }: ImageSize): Promise<Blob> => {
  const bitmap = await createImageBitmap(image);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.convertToBlob({ type: "image/webp", quality });
};
