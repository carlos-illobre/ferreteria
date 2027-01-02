// CU-06 RF-VE-21: searching a product by voice on the computer, in Vender, with a made-up dictation (fakeDictation.ts).
import { expect, type Locator, type Page, test } from "@playwright/test";
import { dictation } from "./fakeDictation";
import { signedIn } from "./signedIn";

const sellBox = "Buscá un producto para sumarlo";
const mic = (page: Page | Locator): Locator => page.getByRole("button", { name: "Buscar por voz" });
const stop = (page: Page): Locator => page.getByRole("button", { name: "Dejar de escuchar" });
// By its name: while it listens it says something else inside.
const box = (page: Page | Locator, name = sellBox): Locator => page.getByLabel(name, { exact: true });

const speak = async (page: Page, ...ways: string[]): Promise<void> => {
  await mic(page).click();
  await expect(stop(page)).toBeVisible();
  await dictation.hears(page, ...ways);
  await dictation.ends(page);
};

test.beforeEach(({ page }) => dictation.install(page));

test("RF-VE-21: en Vender, lo dicho aparece en la caja y al callarse busca como si se escribiera, sin sumar nada", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await expect(mic(page)).toBeVisible();
  // Never by itself.
  expect(await dictation.asked(page)).toBe(0);
  await mic(page).click();
  await expect(box(page)).toHaveAttribute("placeholder", "Te escucho…");
  await expect(page.getByRole("status").filter({ hasText: "Te escucho" })).toHaveCount(1);
  await dictation.hears(page, "silicona doscientos");
  await expect(box(page)).toHaveValue("silicona doscientos");
  await expect(page.getByRole("option")).toHaveCount(0);
  await dictation.hears(page, "silicona doscientos ochenta mililitros");
  await dictation.ends(page);
  await expect(box(page)).toHaveValue("silicona 280 ml");
  await expect(page.getByRole("option").first()).toContainText("Silicona acética");
  await expect(page.getByText("La venta está vacía")).toBeVisible();
  // To be corrected, or to go on with the arrows.
  await expect(box(page)).toBeFocused();
  await page.keyboard.type("x");
  await expect(box(page)).toHaveValue("silicona 280 mlx");
  expect(await dictation.isOpen(page)).toBe(false);
  expect(await dictation.asked(page)).toBe(1);
});

test("RF-VE-21: si lo primero que entendió no encuentra nada, usa otra forma de entenderlo; otro toque termina", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await speak(page, "filicona acética", "silicona acética");
  await expect(box(page)).toHaveValue("silicona acética");
  await mic(page).click();
  await dictation.hears(page, "cable dos y medio milímetros");
  await stop(page).click();
  await expect(box(page)).toHaveValue("cable 2,5 mm");
  await expect(page.getByRole("option").first()).toContainText("Cable unipolar");
});

test("RF-VE-21: callado, lo dice y la caja queda como estaba; escribir mientras escucha la apaga", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await box(page).fill("cinta");
  await mic(page).click();
  await expect(box(page)).toHaveValue("");
  await dictation.ends(page, "no-speech");
  await expect(page.getByText("No te escuché. Tocá el micrófono y probá de nuevo.")).toBeVisible();
  await expect(box(page)).toHaveValue("cinta");
  await mic(page).click();
  await dictation.hears(page, "disco");
  await box(page).press("End");
  await page.keyboard.type("s");
  await expect(box(page)).toHaveValue("discos");
  await expect(mic(page)).toBeVisible();
  expect(await dictation.isOpen(page)).toBe(false);
});

test("RF-VE-21 RF-GE-06: con el micrófono bloqueado dice cómo habilitarlo, y «Reintentar» escucha", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await expect(mic(page)).toBeVisible();
  await dictation.fails(page, "not-allowed");
  await mic(page).click();
  const window = page.getByRole("dialog", { name: "Buscar por voz" });
  await expect(window.getByText("El micrófono está bloqueado")).toBeVisible();
  await expect(window.getByText("Activá «Micrófono».")).toBeVisible();
  await window.getByRole("button", { name: "Reintentar" }).click();
  await expect(window).toHaveCount(0);
  await expect(stop(page)).toBeVisible();
  await dictation.ends(page, "network");
  await expect(page.getByText("No se pudo escuchar. Probá de nuevo o escribí lo que buscás.")).toBeVisible();
  await box(page).fill("silicona");
  await expect(page.getByRole("option").first()).toBeVisible();
});

test("RF-VE-21: sin internet está apagado y dice por qué; se sigue escribiendo, y al volver anda", async ({
  page,
  context,
}) => {
  await signedIn(page, "/sell");
  await expect(mic(page)).toBeVisible();
  await context.setOffline(true);
  await expect(mic(page)).toHaveAttribute("aria-disabled", "true");
  // It takes the tap, which says why.
  // The band of the cut, which comes in meanwhile, moves the page and takes a tip away: the next tap says it.
  await expect(async () => {
    await mic(page).click({ force: true });
    await expect(page.getByRole("tooltip")).toHaveText(
      "Sin internet no se puede buscar por voz. Escribí lo que buscás.",
      { timeout: 500 },
    );
  }).toPass();
  expect(await dictation.asked(page)).toBe(0);
  await box(page).fill("silicona");
  await expect(page.getByRole("option").first()).toBeVisible();
  await context.setOffline(false);
  await expect(mic(page)).not.toHaveAttribute("aria-disabled");
});

test("RF-VE-21: escanear, irse a otra pantalla o esconder la página apagan el micrófono en el momento", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  const listen = async (): Promise<void> => {
    await mic(page).click();
    await expect.poll(() => dictation.isOpen(page)).toBe(true);
  };
  const isOff = (): Promise<void> => expect.poll(() => dictation.isOpen(page)).toBe(false);
  await listen();
  await page.getByRole("button", { name: "Escanear" }).click();
  await isOff();
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
  await listen();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    Reflect.deleteProperty(document, "hidden");
  });
  await isOff();
  await listen();
  await page.getByRole("button", { name: "Mercadería" }).click();
  await expect(page).not.toHaveURL(/sell/);
  await isOff();
});
