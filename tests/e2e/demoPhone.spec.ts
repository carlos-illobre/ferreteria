// CU-01, lineamientos «Ingreso en la computadora» [SI]: the phone on the computer's Ingreso is the real Vender of
// the phone, selling by itself on the invented data of mocks mode. In the production build too: it never asks the
// server (no session needed, no store data shown), whether the computer has a session or not.
import { expect, test, type Page, type Request } from "@playwright/test";
import { signedIn } from "./signedIn";

// The sample sells by itself only for whoever has not asked their device for less motion.
test.use({ contextOptions: { reducedMotion: "no-preference" } });

// What the sample's frame asks the server (the page around it asks for its own Ingreso).
const frameApiRequests = (page: Page): string[] => {
  const asked: string[] = [];
  page.on("request", (request: Request) => {
    const isFrame = request.frame().parentFrame() !== null;
    if (isFrame && new URL(request.url()).pathname.startsWith("/api/")) asked.push(request.url());
  });
  return asked;
};

const expectSellingSample = async (page: Page, asked: string[]): Promise<void> => {
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  const phone = page.frameLocator('iframe[title="Muestra: vender desde el celular"]');
  await expect(phone.getByText("Lo que lleva").first()).toBeVisible();
  // The invented sale of mocks mode, already on the screen.
  await expect(phone.getByText('Llave ajustable profesional 6" serie 700 Cr-V').first()).toBeVisible();
  // It sells by itself: «Cobrar» opens how the customer pays.
  await expect(phone.getByRole("dialog")).toBeVisible({ timeout: 10_000 });
  await expect(phone.getByText("No se pudo cargar")).toHaveCount(0);
  await expect(phone.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  expect(asked).toEqual([]);
  // The sale it sells stays in the frame: the real Vender of this tab never opens it (RF-GE-04 keeps a sale here).
  // The app's keys carry the build's prefix, its folder and "|" (ui-kit/client/storage/storedValue.ts).
  expect(await page.evaluate(() => sessionStorage.getItem("/|ferrebress-sale"))).toBeNull();
};

test("CU-01: sin sesión, el celular de muestra vende solo con datos inventados, sin pedirle nada al servidor", async ({
  page,
}) => {
  const asked = frameApiRequests(page);
  await page.goto("/");
  await expectSellingSample(page, asked);
});

test("CU-01: con sesión, el celular de muestra tampoco muestra datos del local", async ({ page }) => {
  const asked = frameApiRequests(page);
  // Back from Google with an account nobody authorized: Ingreso stays, with the computer's session cookie.
  await signedIn(page, "/?google=denied");
  await expectSellingSample(page, asked);
});

test("CU-01: ?demo=1 fuera del marco es la aplicación de siempre", async ({ page }) => {
  // Without a session, Vender opened by itself with ?demo=1 goes to Ingreso like any screen: no invented data.
  await page.goto("/sell?demo=1");
  await expect(page.getByText("Entrá con tu celular")).toBeVisible();
  await expect(page).not.toHaveURL(/\/sell/);
});
