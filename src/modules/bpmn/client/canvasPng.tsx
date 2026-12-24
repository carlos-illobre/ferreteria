// RF-PN-10: the PNG of the drawing, made on the device: diagramImage's SVG, light on white, drawn at pngScale on a
// canvas (smaller for a very large drawing, S6 UI-6). Its address is a blob: one (the CSP allows images from blob:)
// and it is freed once drawn.
import type { BpmnModel } from "../shared/types";
import { diagramImage, pngScaleFor } from "./diagramImage";

export const canvasPng = async (model: BpmnModel): Promise<Blob> => {
  const { svg, width, height } = diagramImage(model);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const scale = pngScaleFor(width, height);
    canvas.width = Math.floor(width * scale);
    canvas.height = Math.floor(height * scale);
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("PNG not made"))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
};
