// ADR-0061 §5: the pages of a PDF as pictures, the same on every device: a phone's browser shows no PDF inside a page, nor prints one. pdf.js is
// loaded with import() the first time, never in the first load.

// Dots per point: 300 per inch, so the small letters are sharp on paper.
const scale = 300 / 72;

// One worker for the whole visit; again only if it could not be loaded.
const loadLibrary = async () => {
  const [library, worker] = await Promise.all([
    import("pdfjs-dist/legacy/build/pdf.mjs"),
    import("pdfjs-dist/legacy/build/pdf.worker.mjs?worker"),
  ]);
  library.GlobalWorkerOptions.workerPort ??= new worker.default();
  return library;
};

const pictureOf = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The page has no picture"))));
  });

export interface PageDrawing {
  // How wide each page is drawn, in dots; without it, as for paper.
  width?: number;
  // Nobody waits for them any more: it stops, and fails.
  signal?: AbortSignal;
}

export const pdfPages = async (
  pdf: Blob,
  { width, signal = new AbortController().signal }: PageDrawing = {},
): Promise<Blob[]> => {
  const { getDocument } = await loadLibrary();
  const loading = getDocument({ data: new Uint8Array(await pdf.arrayBuffer()) });
  signal.addEventListener("abort", () => void loading.destroy());
  try {
    signal.throwIfAborted();
    const opened = await loading.promise;
    const pages: Blob[] = [];
    // One after the other: each canvas takes tens of megabytes.
    for (let at = 1; at <= opened.numPages; at += 1) {
      const page = await opened.getPage(at);
      const times = width ? width / page.getViewport({ scale: 1 }).width : scale;
      const viewport = page.getViewport({ scale: times });
      const canvas = document.createElement("canvas");
      Object.assign(canvas, { width: Math.round(viewport.width), height: Math.round(viewport.height) });
      await page.render({ canvas, viewport }).promise;
      pages.push(await pictureOf(canvas));
    }
    return pages;
  } finally {
    await loading.destroy();
  }
};
