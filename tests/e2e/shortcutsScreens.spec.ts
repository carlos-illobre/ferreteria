// CU-24 part B (RF-TE-21, RF-TE-23, RF-TE-25): each screen answers its own letters, with the real server.
import { expect, type Page, test } from "@playwright/test";
import { signedIn } from "./signedIn";

const open = async (page: Page, path: string): Promise<void> => {
  await signedIn(page, path);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
};

// The letters over the screen's own buttons, without the ones of the whole app.
const lettersOf = async (page: Page): Promise<string> => {
  await page.keyboard.down("Alt");
  const letters = page.locator("[data-shortcut-letter]");
  await letters.first().waitFor();
  const shown = await letters.allTextContents();
  await page.keyboard.up("Alt");
  return shown
    .filter((letter) => /[A-Z]/.test(letter) && letter !== "I")
    .sort()
    .join("");
};

for (const [path, ready, letters] of [
  ["/lists", "Arrastrá la planilla acá", "P"],
  ["/price-history", "Historial", "B"],
  ["/receive", "Sacar la foto", "AP"],
  ["/orders", "Hacer un pedido", "PT"],
  ["/invoices", "Fotografiar una factura", "PT"],
] as const)
  test(`RF-TE-21: the letters of ${path}`, async ({ page }) => {
    await open(page, path);
    await expect(page.getByText(ready).first()).toBeVisible();
    await expect.poll(() => lettersOf(page)).toBe(letters);
  });

test("RF-TE-21: Productos and a product: their letters, and Alt + X opens the write-off", async ({
  page,
}) => {
  // Tall enough for the foot of the side card: a button out of sight shows no letter.
  await page.setViewportSize({ width: 1366, height: 1000 });
  await open(page, "/catalog");
  await page.getByRole("button", { name: /^Silicona acética/ }).click();
  await expect.poll(() => lettersOf(page)).toBe("BPSU");
  await page.getByRole("button", { name: "Ver la ficha completa" }).click();
  await expect(page).toHaveURL(/\/product\//);
  await expect.poll(() => lettersOf(page)).toBe("LNPUX");
  await page.keyboard.press("Alt+x");
  await expect(page.getByRole("dialog", { name: "Dar de baja" })).toBeVisible();
});

test("RF-TE-21 RF-TE-23: Pedidos: the list or the board, and a new order", async ({ page }) => {
  await open(page, "/orders");
  const board = page.getByRole("radio", { name: "Tablero" });
  const isBoard = await board.isChecked();
  await page.keyboard.press("Alt+t");
  await expect(board).toBeChecked({ checked: !isBoard });
  await page.keyboard.press("Alt+t");
  await expect(board).toBeChecked({ checked: isBoard });
  await page.keyboard.press("Alt+p");
  await expect(page.getByText("ERPA").last()).toBeVisible();
});
