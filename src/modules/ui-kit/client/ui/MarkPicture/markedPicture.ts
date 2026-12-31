// RF-EM-04: the picture with its marks drawn in, at its own resolution, as WebP.
import type { PictureMark } from "./drawing";
import { type MarkLook, paintMarks, type Pen } from "./paintMarks";

export const paintPicture = (
  pen: Pen,
  picture: ImageBitmap,
  { marks, look }: { marks: readonly PictureMark[]; look: MarkLook },
): void => {
  pen.clearRect(0, 0, picture.width, picture.height);
  pen.drawImage(picture, 0, 0);
  paintMarks(pen, marks, look);
};

export const markedPicture = (
  picture: ImageBitmap,
  drawn: { marks: readonly PictureMark[]; look: MarkLook },
  quality: number,
): Promise<Blob> => {
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  paintPicture(canvas.getContext("2d") as OffscreenCanvasRenderingContext2D, picture, drawn);
  return canvas.convertToBlob({ type: "image/webp", quality });
};
