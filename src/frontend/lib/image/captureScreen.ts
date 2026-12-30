// The capture of what the app shows (ADR-0038): the page drawn into an image in the browser, with no
// permission to ask, already shrunk to WebP (ADR-0026 §1). The library is fetched only when it is used, out
// of the first load. A camera's video is left out. A busy state on screen is drawn as before (captureMarks).
import { captureFonts } from "./captureFonts";
import { captureLocalImage } from "./captureLocalImage";
import { isLeftOut, restoreInClone } from "./captureMarks";
import type { ImageSize } from "./imageSizes";

export const captureScreen = async ({ maxSide, quality }: ImageSize): Promise<Blob> => {
  const [{ domToBlob }, cssText] = await Promise.all([import("modern-screenshot"), captureFonts()]);
  const scale = Math.min(1, maxSide / Math.max(innerWidth, innerHeight));
  return domToBlob(document.body, {
    type: "image/webp",
    quality,
    scale,
    width: innerWidth,
    height: innerHeight,
    font: { cssText },
    fetchFn: captureLocalImage,
    filter: (node) => !isLeftOut(node),
    onCloneEachNode: restoreInClone,
  });
};
