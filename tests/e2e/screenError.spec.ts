// CU-03 RF-AN-05 RF-AN-07 (ADR-0052 §5): an uncaught error of someone's screen reaches Anomalías by itself, on the real
// backend: the person sees nothing; whoever holds «Anomalías administrativas» sees it with the screen's name, how many
// times and where in the code, never what the person had there. On the computer and on the phone.
import { expect, test, type Page, type Response } from "@playwright/test";
import { e2eBarePhoneToken, e2ePhoneToken, e2eToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

// As the page's own code would fail: a frame of one of the application's files, and data in the message.
const breakScreen = async (page: Page, message: string): Promise<Response> => {
  const sent = page.waitForResponse((response) => response.url().endsWith("/api/anomalies/screenError"));
  await page.evaluate((text) => {
    const error = new TypeError(text);
    error.stack = `TypeError: ${text}\n    at drawTotal (${location.origin}/assets/sell-4f2a5b6c.js:1:20431)`;
    // Raises it as uncaught (thrown from here, the browser would hide it as another site's).
    reportError(error);
  }, message);
  return sent;
};

for (const isPhone of [false, true]) {
  const where = isPhone ? "el celular" : "la compu";
  // Each on its own screen: with the fixed clock, two on the same one would come in any order.
  const [path, screen] = isPhone ? ["/catalog", "En Productos"] : ["/sell", "En Vender"];
  test(`RF-AN-05 RF-AN-07: un error de la pantalla llega a Anomalías, en ${where}`, async ({
    page,
    browser,
  }) => {
    const failing = await (await phoneContext(browser)).newPage();
    await signedIn(failing, String(path), e2eBarePhoneToken);
    await expect(failing.getByRole("navigation", { name: "Menú" }).getByRole("button").first()).toBeVisible();
    const kind = isPhone ? "teléfono" : "compu";
    const report = await breakScreen(failing, `Falló en ${kind}: "Juan Pérez" de usuario9@ejemplo.com`);
    expect([report.status(), await report.json()]).toEqual([200, { kept: true }]);
    await expect(failing.getByRole("alert")).toHaveCount(0);
    await failing.context().close();

    const viewer = isPhone ? await (await phoneContext(browser)).newPage() : page;
    await signedIn(viewer, "/anomalies", isPhone ? e2ePhoneToken : e2eToken);
    await viewer.getByText(String(screen)).first().click();
    await viewer.getByText("Detalle para quien arregla la aplicación").last().click();
    await expect(viewer.getByText(`TypeError: Falló en ${kind}: "…" de …`).last()).toBeVisible();
    await expect(viewer.getByText("drawTotal · assets/sell-4f2a5b6c.js:1:20431").last()).toBeVisible();
    await expect(viewer.getByText(/Juan Pérez|usuario9/)).toHaveCount(0);
    if (isPhone) await viewer.context().close();
  });
}
