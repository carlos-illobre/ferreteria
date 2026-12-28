// RF-TE-13, RF-TE-23 (S11 UI-1, UI-4, UI-11): a shortcut pressed twice by mistake does one thing, although the first
// one opened a window, changed the screen or took the row out, and although the server is slow.
import { expect, test } from "@playwright/test";
import { addPriced, lines, openKeyboard, pressAfter, refuseSaves } from "./shortcutsPage";

for (const gap of [120, 300])
  test(`RF-TE-13: Productos: Alt + P twice (${gap} ms) adds to the sale and does not charge it`, async ({
    page,
  }) => {
    await openKeyboard(page, "/sell");
    await addPriced(page);
    await openKeyboard(page, "/catalog");
    await page.getByRole("button", { name: /^Silicona acética/ }).click();
    const sent = await refuseSaves(page);
    await page.keyboard.press("Alt+p");
    await pressAfter(page, gap, "Alt+p");
    await expect(page).toHaveURL(/\/sell$/);
    await expect(page.getByRole("textbox", { name: "Cantidad" })).toHaveValue("2");
    expect(sent).toEqual([]);
    await pressAfter(page, 900, "Alt+p");
    await expect(page.getByText(/^Cobrado ·/)).toBeVisible();
    await page.keyboard.press("Alt+z");
  });

test("RF-TE-13: with a Vender that takes long to open, the second Alt + P does not charge as it appears", async ({
  page,
}) => {
  await openKeyboard(page, "/sell");
  await addPriced(page);
  await openKeyboard(page, "/catalog");
  await page.getByRole("button", { name: /^Silicona acética/ }).click();
  await page.route("**/api/sell/sell*", async (route) => {
    await new Promise((done) => setTimeout(done, 1500));
    await route.continue();
  });
  const sent = await refuseSaves(page);
  await page.keyboard.press("Alt+p");
  await expect(page.getByPlaceholder("Buscá un producto para sumarlo")).toBeVisible();
  await page.keyboard.press("Alt+p");
  await pressAfter(page, 300, "Alt+p");
  await expect(page.getByRole("textbox", { name: "Cantidad" })).toHaveValue("2");
  expect(sent).toEqual([]);
});

test("RF-TE-13: Ventas del día: Alt + P twice opens the count of the cash and does not close it", async ({
  page,
}) => {
  // Not closed yet, although another test closed it.
  await page.route("**/api/sales/sales", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ response, json: { ...data, day: { ...data.day, close: null } } });
  });
  await openKeyboard(page, "/sales");
  const sent = await refuseSaves(page);
  await page.keyboard.press("Alt+p");
  await pressAfter(page, 120, "Alt+p");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(sent).toEqual([]);
});

test("RF-TE-24: Ventas del día: in the count of the cash Alt + P only takes the cursor to «Cerrar la caja»; Enter closes it", async ({
  page,
}) => {
  // Open since the morning, and not closed yet, whatever another test did.
  await page.route("**/api/sales/sales", async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    const opening = { time: "08:30", change: 0, by: "Usuario de prueba" };
    await route.fulfill({ response, json: { ...data, day: { ...data.day, opening, close: null } } });
  });
  await openKeyboard(page, "/sales");
  const sent = await refuseSaves(page);
  await page.keyboard.press("Alt+p");
  const window = page.getByRole("dialog", { name: "Cerrar la caja" });
  await expect(window).toBeVisible();
  await pressAfter(page, 700, "Alt+p");
  await expect(window.getByRole("button", { name: "Cerrar la caja" })).toBeFocused();
  await pressAfter(page, 700, "Alt+p");
  expect(sent).toEqual([]);
  await page.keyboard.press("Enter");
  // It goes to the server once its «Deshacer» is gone, 5 s later.
  await expect.poll(() => sent.length, { timeout: 10_000 }).toBe(1);
});

test("RF-TE-13: Facturas: Alt + G twice pays the marked invoice and not the next one", async ({ page }) => {
  await openKeyboard(page, "/invoices");
  await page.getByRole("radio", { name: "Lista" }).click();
  await expect(lines(page).first()).toBeVisible();
  const sent = await refuseSaves(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Alt+g");
  await pressAfter(page, 120, "Alt+g");
  // It goes to the server once its «Deshacer» is gone, 5 s later.
  await expect.poll(() => sent.length, { timeout: 10_000 }).toBe(1);
});

test("RF-TE-13: Ficha: Alt + P right after Alt + X does not write the unit off; later it does", async ({
  page,
}) => {
  await openKeyboard(page, "/catalog");
  await page.getByRole("button", { name: /^Silicona acética/ }).click();
  await page.getByRole("button", { name: "Ver la ficha completa" }).click();
  await expect(page.getByRole("button", { name: "Dar de baja" })).toBeVisible();
  const sent = await refuseSaves(page);
  const window = page.getByRole("dialog", { name: "Dar de baja" });
  await page.keyboard.press("Alt+x");
  await pressAfter(page, 100, "Alt+p");
  await expect(window).toBeVisible();
  expect(sent).toEqual([]);
  await pressAfter(page, 700, "Alt+p");
  await expect(window).toHaveCount(0);
});

test("RF-TE-23: while «Marcar hecho» is being saved, its shortcut does nothing", async ({ page }) => {
  await openKeyboard(page, "/feedback");
  const sent = await refuseSaves(page, 2500);
  await page.keyboard.press("Alt+p");
  await pressAfter(page, 700, "Alt+p");
  await pressAfter(page, 700, "Alt+p");
  expect(sent).toHaveLength(1);
});

test("RF-TE-13: Alt let go with the letter still held writes nothing in the box that opened", async ({
  page,
}) => {
  await openKeyboard(page, "/customers");
  await page.keyboard.down("Alt");
  await page.keyboard.down("p");
  const name = page.getByRole("dialog").getByLabel(/^Nombre/);
  await expect(name).toBeFocused();
  await page.keyboard.up("Alt");
  for (let i = 0; i < 5; i += 1) await page.keyboard.down("p");
  await page.keyboard.up("p");
  await expect(name).toHaveValue("");
  await page.keyboard.press("p");
  await expect(name).toHaveValue("p");
});
