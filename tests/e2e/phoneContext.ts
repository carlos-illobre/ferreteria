// End-to-end tests (ADR-0046): a browser context like the user's phone (RF-US-02, RF-US-06): its size, language and
// time zone, and a camera that "reads" whatever globalThis.e2eCode holds (BarcodeDetector made up).
import { test, type Browser, type BrowserContext } from "@playwright/test";

declare global {
  // The code the phone's camera has in front of it.
  var e2eCode: string | undefined;
}

export const phoneContext = async (browser: Browser): Promise<BrowserContext> => {
  const { baseURL } = test.info().project.use;
  const context = await browser.newContext({
    baseURL: String(baseURL),
    serviceWorkers: "block",
    viewport: { width: 390, height: 844 },
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
  });
  await context.addInitScript(() => {
    (globalThis as unknown as { BarcodeDetector: unknown }).BarcodeDetector = class {
      async detect(): Promise<{ rawValue: string }[]> {
        return globalThis.e2eCode ? [{ rawValue: globalThis.e2eCode }] : [];
      }
    };
  });
  return context;
};
