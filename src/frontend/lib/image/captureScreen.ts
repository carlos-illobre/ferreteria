// The capture of what the app shows (ADR-0038): the page drawn into an image in the browser, with no
// permission to ask, already shrunk to WebP (ADR-0026 §1). The library is fetched only when it is used, out
// of the first load. A camera's video comes out black. A busy state on screen is drawn as before (captureMarks).
import { isLeftOut, restoreInClone } from "./captureMarks";
import type { ImageSize } from "./imageSizes";

export const captureScreen = async ({ maxSide, quality }: ImageSize): Promise<Blob> => {
  const { domToBlob } = await import("modern-screenshot");
  const scale = Math.min(1, maxSide / Math.max(innerWidth, innerHeight));
  return domToBlob(document.body, {
    type: "image/webp",
    quality,
    scale,
    width: innerWidth,
    height: innerHeight,
    filter: (node) => !isLeftOut(node),
    onCloneEachNode: restoreInClone,
  });
};
