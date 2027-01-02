// CU-06 RF-VE-21: searching a product by voice on the phone; and where there is no dictation there is no microphone.
import { expect, type Page, test } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { dictation } from "./fakeDictation";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const speak = async (phone: Page, ...ways: string[]): Promise<void> => {
  await phone.getByRole("button", { name: "Buscar por voz" }).click();
  await expect(phone.getByRole("button", { name: "Dejar de escuchar" })).toBeVisible();
  await dictation.hears(phone, ...ways);
  await dictation.ends(phone);
};

test("RF-VE-21: en el celular, en Vender, Productos e Inventario, sin que se abra el teclado", async ({
  browser,
}) => {
  const context = await phoneContext(browser);
  await dictation.install(context);
  const phone = await context.newPage();
  await signedIn(phone, "/sell", e2ePhoneToken);
  await speak(phone, "disco de ciento quince por un milímetro");
  const box = phone.getByLabel("Buscá un producto", { exact: true });
  await expect(box).toHaveValue("disco 115 x 1 mm");
  await expect(phone.getByRole("option").first()).toContainText("Disco de corte");
  await expect(box).not.toBeFocused();
  // With the microphone in, everything fits in the width.
  const overflow = await phone.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  const right = await box.evaluate((input) => input.closest("label")?.getBoundingClientRect().right);
  expect([overflow, Math.round(right ?? 0)]).toEqual([0, 374]);
  // What does not fit shows its end while it is being said.
  await phone.getByRole("button", { name: "Buscar por voz" }).click();
  await dictation.hears(phone, "cinta aisladora tres eme azul de veinte metros");
  await expect.poll(() => box.evaluate((input) => input.scrollLeft)).toBeGreaterThan(50);
  await dictation.ends(phone);
  await phone.goto("/catalog");
  await speak(phone, "cable dos y medio");
  await expect(box).toHaveValue("cable 2,5");
  await expect(phone.locator("[data-mark]").filter({ hasText: "Cable unipolar" }).first()).toBeVisible();
  await phone.goto("/count");
  await phone
    .getByRole("button", { name: /^Buscar/ })
    .first()
    .click();
  await speak(phone, "siliconas acéticas");
  await expect(phone.getByRole("dialog").getByText("Silicona acética").first()).toBeVisible();
  await dictation.fails(phone, "not-allowed");
  await phone.getByRole("button", { name: "Buscar por voz" }).click();
  await expect(phone.getByText("Entrá a «Permisos» y activá «Micrófono».")).toBeVisible();
  await context.close();
});

test("RF-VE-21: un navegador sin dictado no muestra el micrófono, y se busca escribiendo", async ({
  page,
}) => {
  await page.addInitScript(() => void Reflect.deleteProperty(globalThis, "webkitSpeechRecognition"));
  await signedIn(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("silicona");
  await expect(page.getByRole("option").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Buscar por voz" })).toHaveCount(0);
});
