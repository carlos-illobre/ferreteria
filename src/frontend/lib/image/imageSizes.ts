// How much each kind of image is shrunk on the device before it is uploaded (ADR-0026 §1): the longest
// side in pixels and the WebP quality.
export interface ImageSize {
  maxSide: number;
  quality: number;
}

export const imageSizes = {
  product: { maxSide: 800, quality: 0.75 },
  productThumbnail: { maxSide: 160, quality: 0.7 },
  logo: { maxSide: 320, quality: 0.75 },
  // A photo the AI reads (delivery note, invoice, notebook page, receipt).
  document: { maxSide: 1600, quality: 0.8 },
  // A screen capture sent with a report: as wide as the screen, up to the desktop's 1366 px.
  screenshot: { maxSide: 1366, quality: 0.7 },
} satisfies Record<string, ImageSize>;
