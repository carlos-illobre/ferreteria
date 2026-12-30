// RF-TE-23, RF-TE-26 (S11 UI-5, UI-9, UI-10): a shortcut keeps first what was typed in the box, as leaving it with the
// mouse does; and the device's copy of the keys: gone for good when the person leaves, and never with a key that is not
// allowed.
import { expect, type Page, test } from "@playwright/test";
import { addPriced, openKeyboard, refuseSaves } from "./shortcutsPage";
import { signedIn } from "./signedIn";

const copy = "/|ferrebress-shortcuts";
const kept = (page: Page): Promise<string | null> => page.evaluate((key) => localStorage.getItem(key), copy);

test("RF-TE-23 RF-CO-05: Alt + P keeps the discount just typed before sending the order", async ({
  page,
}) => {
  await openKeyboard(page, "/order/P-0043");
  const discount = page.locator("tbody").getByLabel("Descuento").first();
  await discount.fill("27");
  const sent = await refuseSaves(page);
  await page.keyboard.press("Alt+p");
  // The server has none of it: the order is not sent without its discount, and «Reintentar» begins with it.
  await expect(page.getByText("No se pudo marcar como enviado")).toBeVisible();
  await expect(discount).toBeFocused();
  await page.getByRole("button", { name: "Reintentar" }).last().click();
  await expect.poll(() => sent.length).toBe(3);
  for (const change of sent) expect(change).toMatch(/^\/api\/orders\/draft .*27/);
});

test("RF-TE-23 RF-CO-05: the discount goes once: the order is sent with it, and no false notice comes", async ({
  page,
}) => {
  await openKeyboard(page, "/order/P-0043");
  const sent: string[] = [];
  await page.route("**/api/orders/*", (route) => {
    const request = route.request();
    if (request.method() === "GET") return route.fallback();
    sent.push(new URL(request.url()).pathname);
    return route.fulfill({ json: {} });
  });
  const discount = page.locator("tbody").getByLabel("Descuento").first();
  await discount.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("22");
  await page.keyboard.press("Alt+p");
  await expect(page.getByText("Pedido marcado como enviado")).toBeVisible();
  expect(sent).toEqual(["/api/orders/draft", "/api/orders/send"]);
});

// Nothing reaches the server: its session is of the other tests too.
const changeKey = async (page: Page): Promise<void> => {
  await signedIn(page, "/shortcuts");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await page.route("**/api/settings/shortcuts", (route) =>
    route.request().method() === "GET"
      ? route.continue()
      : route.fulfill({ json: route.request().postDataJSON() }),
  );
  await page.route(/signOut/, async (route) => {
    await page.route("**/api/**", (other) =>
      other.fulfill({ status: 401, json: { code: "x", message: "x" } }),
    );
    await route.fulfill({ json: {} });
  });
  await page.getByRole("button", { name: "Cambiar la tecla de «Buscar»" }).first().click();
  await page.keyboard.press("Alt+q");
  await expect.poll(() => kept(page)).toContain("Alt+Q");
};

test("RF-TE-26 RF-US-31: «Deshacer» after «Salir» does not bring the keys back to the device", async ({
  page,
}) => {
  await changeKey(page);
  await page
    .getByRole("button", { name: /usuario1/i })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Salir" }).click();
  await expect.poll(() => kept(page)).toBeNull();
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(page.getByRole("button", { name: "Deshacer" })).toHaveCount(0);
  expect(await kept(page)).toBeNull();
});

test("RF-TE-26 RF-US-31: leaving from Configuración takes the keys off the device", async ({ page }) => {
  await changeKey(page);
  await page
    .getByRole("link", { name: "Configuración" })
    .or(page.getByRole("button", { name: "Configuración" }))
    .first()
    .click();
  await expect(page).toHaveURL(/\/settings$/);
  await page.locator('[data-shortcut="app.signOut"]').click();
  await expect.poll(() => kept(page)).toBeNull();
});

test("RF-TE-20: a key in the device's copy that is not allowed is not used", async ({ page }) => {
  await openKeyboard(page, "/sell");
  await addPriced(page);
  await page.evaluate((key) => localStorage.setItem(key, '[{"action":"sell.charge","keys":"A"}]'), copy);
  await page.route("**/api/settings/shortcuts", (route) => route.abort());
  await page.reload();
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await page.keyboard.press("Alt+b");
  await page.keyboard.type("a");
  await expect(page.getByPlaceholder("Buscá un producto para sumarlo")).toHaveValue("a");
  expect(await page.getByText(/^Cobrado ·/).count()).toBe(0);
});

for (const [what, choices] of [
  ["the same", []],
  ["others", [{ action: "sell.find", keys: "Alt+K" }]],
] as const)
  test(`RF-TE-22 RF-TE-26: the person's keys arrive with Alt held, ${what}: the letters stay, with them`, async ({
    page,
  }) => {
    let answer = (): void => undefined;
    const isAnswered = new Promise<void>((done) => (answer = done));
    await page.route("**/api/settings/shortcuts", async (route) => {
      await isAnswered;
      await route.fulfill({ json: { choices } });
    });
    await openKeyboard(page, "/sell");
    await page.keyboard.down("Alt");
    const letters = page.locator("[data-shortcut-letter]");
    await expect(letters.filter({ hasText: /^B$/ })).toHaveCount(1);
    const before = await letters.allTextContents();
    answer();
    await expect.poll(() => kept(page)).toBe(JSON.stringify(choices));
    const after = before.map((letter) => (choices.length && letter === "B" ? "K" : letter));
    await expect(letters).toHaveText(after);
    await page.keyboard.up("Alt");
    await expect(letters).toHaveCount(0);
  });
