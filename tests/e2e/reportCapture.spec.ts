// RF-EM-01, ADR-0038, ADR-0043 §3: the capture of a report is drawn under the site's Content-Security-Policy, with the app's own letters and
// with the photos made on the device, which no request may read back.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

declare global {
  interface Window {
    drawn: string[];
    blocked: string[];
  }
}

// What the drawing goes through, and what the policy blocks meanwhile.
const watchDrawing = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    window.drawn = [];
    window.blocked = [];
    addEventListener("securitypolicyviolation", ({ violatedDirective, blockedURI }) =>
      window.blocked.push(`${violatedDirective} ${blockedURI}`),
    );
    const { set, get } = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src") ?? {};
    Object.defineProperty(HTMLImageElement.prototype, "src", {
      configurable: true,
      get,
      set(this: HTMLImageElement, url: string) {
        if (url.startsWith("data:image/svg+xml")) window.drawn.push(decodeURIComponent(url));
        set?.call(this, url);
      },
    });
  });

const magenta = async (page: Page): Promise<Buffer> => {
  const data = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement("canvas"), { width: 300, height: 300 });
    const context = canvas.getContext("2d") as CanvasRenderingContext2D;
    context.fillStyle = "#ff00ff";
    context.fillRect(0, 0, 300, 300);
    return canvas.toDataURL("image/png");
  });
  return Buffer.from(data.replace(/^.*,/, ""), "base64");
};

const capture = (page: Page): Locator =>
  page.getByRole("dialog", { name: /^Reportar/ }).locator("figure img");

const report = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "Reportar un error o una mejora" }).click();
  await page.getByRole("dialog", { name: /^Reportar/ }).waitFor();
  await expect(capture(page)).toHaveCount(1);
};

test("RF-EM-01: la captura lleva las letras de la aplicación, sin nada que el sitio bloquee", async ({
  page,
}) => {
  await watchDrawing(page);
  await signedIn(page, "/sell");
  await page.getByText("Lo que lleva").first().waitFor();
  await report(page);
  const { drawn, blocked } = await page.evaluate(() => ({ drawn: window.drawn, blocked: window.blocked }));
  expect(blocked).toEqual([]);
  const fonts = drawn.join().match(/@font-face\s*\{[^}]*\}/g) ?? [];
  expect(fonts.some((font) => /Kanit/.test(font))).toBe(true);
  expect(fonts.every((font) => /url\("?data:font\/woff2;base64,/.test(font))).toBe(true);
});

test("RF-EM-01: una foto recién sacada sale en la captura", async ({ page }) => {
  // Until it is on the server, the page shows the one of the device.
  await page.route("**/api/catalog/photo", () => new Promise(() => undefined));
  await signedIn(page, "/catalog");
  const buffer = await magenta(page);
  const take = page.getByRole("button", { name: /^Sacarle una foto a/ }).first();
  // Alone in the list, whatever photos other tests left: the capture shows a list from its top.
  const name = (await take.getAttribute("aria-label"))?.replace("Sacarle una foto a ", "") ?? "";
  await page.getByPlaceholder("Buscá por nombre, marca o código").fill(name);
  await expect(page.getByRole("button", { name: /^Sacarle una foto a/ })).toHaveCount(1);
  await take.click();
  await page
    .getByRole("dialog", { name: "Sacarle una foto" })
    .locator("input[type=file]")
    .setInputFiles({ name: "foto.png", mimeType: "image/png", buffer });
  const photo = page.locator('img[src^="blob:"]').first();
  await expect(photo).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await report(page);
  const pixels = await capture(page).evaluate(async (image: HTMLImageElement) => {
    await image.decode();
    const canvas = new OffscreenCanvas(image.naturalWidth, image.naturalHeight);
    const context = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    // By its hue: the window that closes still darkens the screen, more in dark mode, which another test may have left on.
    const isMagenta = ([red = 0, green = 0, blue = 0]: Uint8ClampedArray): boolean =>
      Math.min(red, blue) - green > 120;
    let found = 0;
    for (let at = 0; at < data.length; at += 4) found += Number(isMagenta(data.subarray(at, at + 3)));
    return found;
  });
  expect(pixels).toBeGreaterThan(200);
});

test("RF-EM-01, ADR-0038 §4: con la cámara prendida, la captura sale igual", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signedIn(page, "/receive");
  await expect(page.locator("video")).toBeVisible();
  await report(page);
});
