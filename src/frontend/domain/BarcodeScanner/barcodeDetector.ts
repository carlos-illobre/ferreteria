// ADR-0035 §1 §3: Chrome's own BarcodeDetector where it has one (Android); elsewhere (Windows) the
// barcode-detector library, loaded with import() the first time the camera opens, never in the first load.
import type { BarcodeDetector, BarcodeFormat } from "barcode-detector/ponyfill";

// EAN-13, EAN-8, UPC-A, UPC-E, Code 128 and the QR of the sign-in.
const FORMATS: BarcodeFormat[] = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "qr_code"];

// The library's WebAssembly is served by the app itself (CSP `default-src 'self'`, ADR-0043), not its CDN.
const loadLibrary = async (): Promise<typeof BarcodeDetector> => {
  const [library, wasm] = await Promise.all([
    import("barcode-detector/ponyfill"),
    import("../../../../node_modules/.pnpm/zxing-wasm@3.1.9_@types+emscripten@1.41.6/node_modules/zxing-wasm/dist/reader/zxing_reader.wasm?url"),
  ]);
  library.setZXingModuleOverrides({ locateFile: () => wasm.default });
  return library.BarcodeDetector;
};

const create = async (): Promise<BarcodeDetector> => {
  const native = (globalThis as { BarcodeDetector?: typeof BarcodeDetector }).BarcodeDetector;
  const Detector = native ?? (await loadLibrary());
  return new Detector({ formats: FORMATS });
};

let detector: Promise<BarcodeDetector> | null = null;

// One detector for the whole visit: the library and its WebAssembly load once (again only if that failed).
export const barcodeDetector = (): Promise<BarcodeDetector> =>
  (detector ??= create().catch((error: unknown) => {
    detector = null;
    throw error;
  }));
