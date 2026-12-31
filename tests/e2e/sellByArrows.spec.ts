// CU-24, RF-TE-39 to RF-TE-43: whole sales with only the four arrows, Enter and what is written in the search box: no Tab, no
// Alt, no Esc and no mouse.
import { expect, test } from "@playwright/test";
import { chargeWindow } from "./confirmCharge";
import { go, marked, press, write } from "./keyboardSteps";
import { markupButton } from "./markupSteps";
import { scan, watchScans } from "./scanTyped";
import {
  confirmByEnter,
  finder,
  lines,
  done,
  open,
  look,
  add,
  addPriced,
  toPanel,
  undo,
  chargeIt,
} from "./sellSteps";

test("a product never sold: its profit is asked for as it comes, and «Cobrar» takes to it while it is missing", async ({
  page,
}) => {
  await open(page);
  // The first one of the brand: another test may have imported one more, which nobody sold either.
  await add(page, "suprabond");
  await expect(marked(page)).toHaveText("300%");
  await expect(page.getByText("elegí la ganancia (← → y Enter)")).toBeVisible();
  // An Enter pressed twice chooses nothing.
  await press(page, "Enter");
  await expect(page.getByRole("radio", { name: "300%" })).not.toBeChecked();
  await go(page, "ArrowUp", /adhesivo/i);
  await press(page, "ArrowRight");
  await go(page, "ArrowDown", "Falta el precio de 1 producto");
  await press(page, "Enter");
  await expect(marked(page)).toHaveText("300%");
  await look(page);
  await press(page, "ArrowRight", "Enter");
  await expect(markupButton(page, 200)).toBeVisible();
  await expect(marked(page)).toContainText(/adhesivo/i);
  await chargeIt(page);
});

test("two products: the quantity and the price of one, and the other taken out", async ({ page }) => {
  await open(page);
  await addPriced(page, "cable unipolar");
  await addPriced(page, "norton");
  await go(page, "ArrowDown", "Cable unipolar");
  await press(page, "Enter");
  const window = page.getByRole("dialog", { name: "Producto" });
  const quantity = window.getByRole("textbox", { name: "Cantidad" });
  await expect(quantity).toBeFocused();
  await press(page, "ArrowRight", "ArrowRight", "ArrowLeft");
  await expect(quantity).toHaveValue("1,5");
  // A moment after it: an Enter that comes right behind a digit is a barcode reader's (RF-TE-14).
  await write(page, "12");
  await press(page, "ArrowDown", "ArrowRight", "Enter");
  await go(page, "ArrowDown", "Ver la ficha completa");
  await press(page, "ArrowRight");
  await expect(marked(page).last()).toHaveText("Cerrar");
  await press(page, "Enter");
  await expect(window).toHaveCount(0);
  await expect(lines(page).filter({ hasText: "Cable" }).getByRole("textbox")).toHaveValue("12");
  await look(page);

  await go(page, "ArrowUp", "Norton");
  await press(page, "Enter");
  await expect(quantity).toBeFocused();
  // The window takes its cursor once drawn: before that, no person has gone on to the next one.
  await look(page);
  await press(page, "ArrowDown", "ArrowUp");
  await go(page, "ArrowRight", "Precio a mano");
  await press(page, "Enter");
  await expect(page.locator("#manual-price")).toBeFocused();
  await write(page, "9000");
  await press(page, "Enter");
  await expect(page.getByText("En esta venta va a mano")).toBeVisible();
  await look(page);
  await go(page, "ArrowRight", /^Sacar$/);
  await press(page, "Enter");
  await expect(lines(page)).toHaveCount(1);
  await look(page);
  await chargeIt(page);
});

test("invoice A for a customer", async ({ page }) => {
  await open(page);
  await addPriced(page, "cable unipolar");
  await toPanel(page);
  await go(page, "ArrowDown", /^Sin cliente/);
  await press(page, "Enter");
  await expect(page.getByPlaceholder("Buscar por nombre")).toBeFocused();
  await write(page, "alamos");
  await press(page, "ArrowDown", "Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Factura A" })).toBeChecked();
  await look(page);
  await go(page, "ArrowDown", /^Cobrar \$/);
  await press(page, "Enter");
  await confirmByEnter(page);
  await undo(page);
});

test("on account: the way to pay asks whose it is, and the sale goes to them", async ({ page }) => {
  await open(page);
  await addPriced(page, "cable unipolar");
  await toPanel(page);
  await go(page, "ArrowDown", "Efectivo");
  await press(page, "Enter");
  await expect(page.getByRole("radiogroup", { name: "Medio de pago" })).toBeVisible();
  await go(page, "ArrowDown", "Cuenta corriente");
  await press(page, "Enter");
  const whose = page.getByRole("dialog", { name: "¿A cuenta de quién?" });
  await expect(whose.getByPlaceholder("Buscar por nombre")).toBeFocused();
  await press(page, "ArrowDown", "Enter");
  await expect(whose).toHaveCount(0);
  await look(page);
  await go(page, "ArrowDown", /^Cobrar \$.*Cuenta corriente/);
  await press(page, "Enter");
  await confirmByEnter(page);
  await undo(page);
});

test("the invoice changed by hand, and the sale charged and undone", async ({ page }) => {
  await open(page);
  await addPriced(page, "cable unipolar");
  await toPanel(page);
  await go(page, "ArrowDown", "Factura B");
  await press(page, "ArrowRight", "Enter");
  await expect(page.getByRole("radio", { name: "Factura A" })).toBeChecked();
  await go(page, "ArrowDown", /^Cobrar \$/);
  await press(page, "Enter");
  await confirmByEnter(page);
  await undo(page);
  await expect(page.getByRole("radio", { name: "Factura A" })).toBeChecked();
  // The mark is not on «Cobrar» again by itself.
  await press(page, "Enter");
  expect(await done(page).count()).toBe(0);
});

test("with the mark on «Cobrar», a held Enter charges once and a barcode reader does not", async ({
  page,
}) => {
  await watchScans(page);
  await open(page);
  await addPriced(page, "cable unipolar");
  await toPanel(page);
  await go(page, "ArrowDown", /^Cobrar \$/);
  await scan(page, "7791234567890");
  await page.waitForTimeout(400);
  expect(await done(page).count()).toBe(0);
  await finder(page).fill("");
  await toPanel(page);
  await go(page, "ArrowDown", /^Cobrar \$/);
  // Held, it only asks: neither that one nor a reader's says yes.
  for (let i = 0; i < 6; i += 1) await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");
  await expect(chargeWindow(page)).toBeVisible();
  await look(page);
  await scan(page, "7791234567890");
  await page.waitForTimeout(400);
  expect(await done(page).count()).toBe(0);
  await confirmByEnter(page);
  await expect(done(page)).toHaveCount(1);
});
