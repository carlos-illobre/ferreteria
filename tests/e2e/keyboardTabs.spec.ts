// RF-TE-04, RF-TE-05, CU-24: the tabs inside a screen or a card, walked with the arrows as the section's are.
import { expect, type Page, test } from "@playwright/test";
import { e2eIssuerToken } from "./e2eSession";
import { go, goTo, marked, press, write } from "./keyboardSteps";
import { signedIn } from "./signedIn";

const open = async (page: Page, path: string, token?: string): Promise<void> => {
  await signedIn(page, path, token);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
};
const walk = async (page: Page, steps: [key: string, name: RegExp | string][]): Promise<void> => {
  for (const [key, name] of steps) {
    await press(page, key);
    await expect(marked(page)).toHaveText(name);
  }
};
const role = (page: Page, name: "radio" | "tab"): Promise<void> =>
  expect(marked(page)).toHaveAttribute("role", name);

test("Administración: the groups of Parámetros, from the menu and back", async ({ page }) => {
  await open(page, "/admin");
  await press(page, "Alt+0");
  // With tabs in the section, → stops at them first.
  await press(page, "ArrowRight");
  if (await page.locator("[data-frame-tabs] [data-marked]").count()) await press(page, "ArrowDown");
  await expect(marked(page)).toHaveText("Precios");
  await walk(page, [
    ["ArrowRight", "Ventas"],
    ["ArrowRight", "Stock"],
    ["ArrowLeft", "Ventas"],
  ]);
  await expect(page.locator('[data-mark-box="top"]')).toBeVisible();
  await press(page, "Enter");
  await expect(page.getByRole("radio", { name: "Ventas", exact: true })).toBeChecked();
  await expect(marked(page)).toHaveText("Ventas");
  await walk(page, [["ArrowLeft", "Precios"]]);
  await press(page, "ArrowLeft");
  await expect(page.locator("[data-letters] [data-marked], [data-frame-tabs] [data-marked]")).toHaveCount(1);
});

test("Productos, a tab of its section with filters: from the tabs down to the rows, and back", async ({
  page,
}) => {
  await goTo(page, { letter: "l", path: "/catalog", tabs: 1 });
  await expect(page.getByRole("radiogroup", { name: "Stock" })).toBeVisible();
  await expect(async () => {
    await press(page, "Escape", "Alt+0", "ArrowRight");
    await expect(marked(page)).toHaveAttribute("role", "tab", { timeout: 300 });
  }).toPass({ timeout: 10_000 });
  // The line of the search box, straight to what it found, and up through the filters.
  const finder = page.getByPlaceholder("Buscá por nombre, marca o código");
  await press(page, "ArrowDown", "ArrowRight");
  await expect(finder).toHaveAttribute("data-marked", "");
  await press(page, "ArrowDown");
  await expect(marked(page)).toHaveAttribute("data-mark", "");
  await press(page, "ArrowUp");
  await go(page, "ArrowLeft", /^Todos\d/);
  await walk(page, [["ArrowRight", /^Sin contar/]]);
  // By the line of the search box, on what is nearest.
  await press(page, "ArrowUp", "ArrowUp");
  await role(page, "tab");
});

test("Costos: the section's tabs and, under them, the ones of Recibos de sueldo", async ({ page }) => {
  await open(page, "/expenses", e2eIssuerToken);
  await press(page, "Alt+0");
  await walk(page, [
    ["ArrowRight", "Costos fijos"],
    ["ArrowRight", "Recibos de sueldo"],
  ]);
  await press(page, "Enter");
  await expect(page).toHaveURL(/\/payslips$/);
  // The amounts start hidden, however it was opened (RF-RS-47).
  await expect(page.getByRole("button", { name: "Mostrar los importes" })).toBeVisible();
  await press(page, "Escape", "Alt+0");
  await walk(page, [
    ["ArrowRight", "Recibos de sueldo"],
    ["ArrowDown", "Recibos"],
    ["ArrowRight", "Empleados"],
    ["ArrowUp", "Recibos de sueldo"],
    ["ArrowDown", "Recibos"],
    ["ArrowRight", "Empleados"],
  ]);
  await press(page, "Enter");
  await expect(page).toHaveURL(/\/employees$/);
});

test("Cliente: «Lo que debe» and «Pagos», with nothing marked before", async ({ page }) => {
  await open(page, "/customers");
  await page.locator("tbody [data-mark-main]").first().click();
  await page.getByRole("radio", { name: "Pagos" }).waitFor();
  await press(page, "ArrowRight");
  await expect(marked(page)).toHaveText("Lo que debe");
  await walk(page, [["ArrowRight", "Pagos"]]);
  await press(page, "Enter");
  await expect(page.getByRole("radio", { name: "Pagos" })).toBeChecked();
  await expect(marked(page)).toHaveText("Pagos");
});

test("Clientes: from the search box ↓ goes to what it found, and ↑ to the filters", async ({ page }) => {
  await goTo(page, { letter: "c", path: "/customers" });
  const finder = page.getByPlaceholder("Buscá un cliente por nombre");
  await expect(finder).toBeFocused();
  await write(page, "ruiz");
  await press(page, "ArrowDown");
  await expect(marked(page)).toContainText("Ruiz");
  await press(page, "ArrowUp");
  await role(page, "radio");
  await expect(finder).toBeFocused();
});
