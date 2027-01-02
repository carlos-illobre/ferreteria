// End-to-end tests (ADR-0046): a browser context like the user's phone (RF-US-02, RF-US-06): its size, language and
// time zone, and a camera that "reads" whatever globalThis.e2eCode holds (fakeBarcodeCamera).
import { test, type Browser, type BrowserContext } from "@playwright/test";
import { fakeBarcodeCamera } from "./fakeBarcodeCamera";

export interface PhoneOptions {
  // Only for what the service worker does (ADR-0036): elsewhere it would answer instead of the server under test.
  serviceWorkers?: "allow" | "block";
  // Another server than the tests' (recover.spec.ts).
  baseURL?: string;
}

export const phoneContext = async (
  browser: Browser,
  { serviceWorkers = "block", baseURL = String(test.info().project.use.baseURL) }: PhoneOptions = {},
): Promise<BrowserContext> => {
  const context = await browser.newContext({
    baseURL,
    serviceWorkers,
    viewport: { width: 390, height: 844 },
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
  });
  await fakeBarcodeCamera(context);
  return context;
};
