// What the tests of a delivery note read in sight share (deliveryNoteLive.spec.ts, deliveryNotePhone.spec.ts): the photo given and its lines coming.
import { expect, type Locator, type Page } from "@playwright/test";
import { useAiKey } from "./aiKey";
import { letAiWrite } from "./aiPace";
import { e2eConfirmedToken } from "./e2eSession";

const photo = "src/frontend/features/login/assets/local.jpg";
export const cut = "Se cortó: pueden faltar renglones";

export const screws = "Leído: «Tornillo autoperforante 8x1 (x100)»";
export const tape = "Leído: «Cinta aisladora 20 m negra»";
export const breaker = "Leído: «Llave térmica 2x16 A»";
// Also the ones that cannot be used yet, which no role finds.
export const line = (page: Page, text: string): Locator => page.getByText(text, { exact: true });
export const locked = (page: Page): Locator => page.locator("[inert]").filter({ hasText: "Leído:" });
export const confirmIt = (page: Page): Locator => page.getByRole("button", { name: /^Confirmar y sumar/ });
// Its place in the page, not where it is drawn while it comes in.
export const topOf = (one: Locator): Promise<number> =>
  one.evaluate((element) => {
    let top = 0;
    for (let at: Element | null = element; at instanceof HTMLElement; at = at.offsetParent)
      top += at.offsetTop;
    return top;
  });

export const openWith = async (page: Page, key: string, token = e2eConfirmedToken): Promise<void> => {
  await useAiKey(page, { key, token });
  await page.goto("/receive");
};
export const upload = async (page: Page): Promise<void> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Subir un archivo" }).click();
  await (await chooser).setFiles(photo);
};
// The phone's own camera, held still.
export const shoot = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => (document.querySelector("video")?.videoWidth ?? 0) > 0);
  await page.getByRole("button", { name: "Sacar la foto" }).click();
};

export const seesItRead = async (page: Page, last: string): Promise<void> => {
  await expect(page.getByText("Mirando el remito…").last()).toBeVisible();
  await letAiWrite();
  await expect(page.getByText("Leyendo… 1 renglón", { exact: true })).toBeVisible();
  await expect(page.getByText("Proveedor de prueba").first()).toBeVisible();
  await expect(locked(page)).toHaveCount(1);
  // The supplier is not picked meanwhile: the next line would put the one read again.
  const pick = page.getByRole("button", { name: /^(Elegir|Cambiar)$/ });
  await expect(pick.and(page.locator(":not([aria-disabled])"))).toHaveCount(0);
  const top = await topOf(line(page, screws));
  await letAiWrite();
  await expect(page.getByText("Leyendo… 2 renglones", { exact: true })).toBeVisible();
  const second = await topOf(line(page, tape));
  await letAiWrite(2);
  await expect(page.getByText("Se leyeron 3 renglones · revisalos")).toBeVisible();
  await expect(locked(page)).toHaveCount(0);
  await expect(line(page, breaker)).toBeAttached();
  // A row's height has fractions, and its place is told in whole pixels: one more or less is the same place.
  for (const [text, at] of [
    [screws, top],
    [tape, second],
  ] as const)
    expect(Math.abs((await topOf(line(page, text))) - at)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: last })).not.toHaveAttribute("aria-disabled");
};
