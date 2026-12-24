// End-to-end tests (ADR-0035 §1): a camera that "reads" whatever globalThis.e2eCode holds (BarcodeDetector made up),
// for the phone's context (phoneContext.ts) and for the computer's own camera.
import type { BrowserContext } from "@playwright/test";

declare global {
  // The code the camera has in front of it.
  var e2eCode: string | undefined;
}

export const fakeBarcodeCamera = async (context: BrowserContext): Promise<void> => {
  await context.addInitScript(() => {
    (globalThis as unknown as { BarcodeDetector: unknown }).BarcodeDetector = class {
      async detect(): Promise<{ rawValue: string }[]> {
        return globalThis.e2eCode ? [{ rawValue: globalThis.e2eCode }] : [];
      }
    };
  });
};
