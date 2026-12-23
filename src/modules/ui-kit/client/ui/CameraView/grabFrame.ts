// ADR-0035 §4: the camera's current frame, whole, as the photo to shrink (ADR-0026 §1) before it is used.
export const grabFrame = async (video: HTMLVideoElement): Promise<Blob> => {
  const canvas = new OffscreenCanvas(video.videoWidth, video.videoHeight);
  (canvas.getContext("2d") as OffscreenCanvasRenderingContext2D).drawImage(video, 0, 0);
  return canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 });
};
