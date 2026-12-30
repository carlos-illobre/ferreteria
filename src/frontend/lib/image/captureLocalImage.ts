// RF-EM-01, ADR-0043 §3: an image made on the device (blob:) for the capture. The site's Content-Security-Policy lets the page show it but no
// request read it back, as the library would: it is drawn again. false: any other image, which the library asks for by itself.
export const captureLocalImage = async (url: string): Promise<string | false> => {
  if (!url.startsWith("blob:")) return false;
  const image = Object.assign(new Image(), { src: url });
  await image.decode();
  const canvas = document.createElement("canvas");
  Object.assign(canvas, { width: image.naturalWidth, height: image.naturalHeight });
  canvas.getContext("2d")?.drawImage(image, 0, 0);
  return canvas.toDataURL("image/webp");
};
