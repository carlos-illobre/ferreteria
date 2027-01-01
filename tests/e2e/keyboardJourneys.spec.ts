// CU-24, part A: Vender, Listas de precios and Mercadería used with the keyboard alone, from the menu.
import { expect, test } from "@playwright/test";
import {
  arrowTo,
  button,
  go,
  goTo,
  marked,
  markRow,
  openMore,
  press,
  pressButton,
  write,
} from "./keyboardSteps";
import { markupButton } from "./markupSteps";

test("Vender: a whole sale, from the search to «Cobrado»", async ({ page }) => {
  await goTo(page, { letter: "v", path: "/sell" });
  const finder = page.getByPlaceholder("Buscá un producto para sumarlo");
  await expect(finder).toBeFocused();
  await write(page, "silicona");
  await expect(page.getByRole("option", { name: /Silicona acética/ })).toBeVisible();
  await press(page, "Enter");
  await markRow(page, "Silicona acética");
  await expect(finder).toBeFocused();
  await openMore(page);
  // Its number while it was never sold; with a profit, «Ganancia», which opens them on the one it has.
  if (await page.getByRole("menuitem", { name: /^Ganancia 100 % 3$/ }).count()) await press(page, "3");
  else {
    await press(page, "g");
    await expect(marked(page).last()).toHaveText(/ %$/);
    await page.waitForTimeout(650);
    await go(page, "ArrowDown", "25 %");
    await go(page, "ArrowUp", /^100 %$/);
    await press(page, "Enter");
  }
  await expect(markupButton(page, 100)).toBeVisible();
  await arrowTo(page, page.locator('[aria-haspopup="listbox"]'));
  await press(page, "Enter");
  await expect(marked(page).last()).toContainText("Efectivo");
  await press(page, "ArrowDown", "Enter");
  await pressButton(page, /^Cobrar \$ .* Mercado Pago/);
  // The mark is on «Cobrar».
  await expect(marked(page).last()).toHaveText("Cobrar");
  await page.waitForTimeout(650);
  await press(page, "Enter");
  await expect(page.getByText(/^Cobrado ·/)).toBeVisible();
});

test("Planillas: an earlier import opens in Historial", async ({ page }) => {
  await goTo(page, { letter: "l", path: "/lists" });
  await markRow(page, /\d+ productos? ·/);
  await press(page, "Enter");
  await expect(page).toHaveURL(/\/price-history/);
});

test("Productos: one opens beside the list, and its other things", async ({ page }) => {
  await goTo(page, { letter: "l", path: "/catalog", tabs: 1 });
  await markRow(page, "Silicona acética");
  await press(page, "Enter");
  await expect(
    page
      .getByRole("complementary")
      .getByText(/Silicona acética/)
      .first(),
  ).toBeVisible();
  await openMore(page);
  await press(page, "Escape");
  await expect(marked(page)).toContainText("Silicona acética");
});

test("Historial: a product, and its page", async ({ page }) => {
  await goTo(page, { letter: "l", path: "/price-history", tabs: 2 });
  const name = await page.locator("tbody [data-mark-main]").first().innerText();
  await markRow(page, name);
  await press(page, "Enter");
  await expect(page).toHaveURL(/\/product\/./);
  await pressButton(page, "Editar ubicación y mínimo");
  await expect(page.getByRole("dialog").locator("input:focus")).toHaveCount(1);
  // The first one takes the cursor out of its box.
  await press(page, "Escape", "Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(button(page, "Editar ubicación y mínimo")).toHaveAttribute("data-marked", "");
});

test("Inventario: one of the suggested opens to be counted", async ({ page }) => {
  await goTo(page, { letter: "m", path: "/count" });
  const name = (
    await page
      .locator("[data-mark]")
      .filter({ hasText: /\d ventas?$/ })
      .first()
      .innerText()
  ).split("\n")[0];
  await markRow(page, name ?? "");
  await press(page, "Enter");
  await expect(page.locator("[data-mark]").filter({ hasText: name ?? "" })).toHaveCount(0);
  await expect(page.getByText(name ?? "").first()).toBeVisible();
});

test("Recepción: choosing the photo's file", async ({ page }) => {
  await goTo(page, { letter: "m", path: "/receive", tabs: 1 });
  const chooser = page.waitForEvent("filechooser");
  await pressButton(page, "Subir un archivo");
  await chooser;
});

test("Pedidos and Pedido: a card opens, and its header's actions", async ({ page }) => {
  await goTo(page, { letter: "m", path: "/orders", tabs: 2 });
  // The first column is what is to be ordered; the orders come after it.
  await page.locator('[data-card^="P-"]').first().waitFor();
  await press(page, "Escape", "ArrowDown");
  // → goes over the card's own button and on to the next column.
  await go(page, "ArrowRight", /P-\d+/);
  await press(page, "Enter");
  await expect(page).toHaveURL(/\/order\/./);
  await button(page, "Cancelar el pedido").waitFor();
  await openMore(page);
  await expect(page.getByRole("menuitem", { name: /^Cancelar el pedido/ })).toBeVisible();
  await press(page, "Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test("Facturas: the photo's window", async ({ page }) => {
  await goTo(page, { letter: "m", path: "/invoices", tabs: 3 });
  await pressButton(page, "Fotografiar una factura");
  await expect(page.getByRole("dialog")).toBeVisible();
  await press(page, "Escape");
  await expect(button(page, "Fotografiar una factura")).toHaveAttribute("data-marked", "");
});
