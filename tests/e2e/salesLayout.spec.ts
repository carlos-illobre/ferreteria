// CU-10 RF-VE-05 RF-VE-12 RF-US-22, docs/ux/lineamientos.md «Ventas del día»: the day in one visible button, the main button
// always in its place, and one strong button on the screen, on the computer and on the phone.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

const dayButton = (page: Page): Locator => page.getByRole("button", { name: "Ver otro día" });
const paperButton = (page: Page): Locator => page.getByRole("button", { name: "Cargar ventas en papel" });
const cashButton = (page: Page): Locator => page.locator("[data-shortcut='sales.cash']");

// The labels of the buttons with the main one's colour.
const strongOnes = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const sample = document.body.appendChild(document.createElement("i"));
    sample.style.background = "var(--action)";
    const strong = getComputedStyle(sample).backgroundColor;
    sample.remove();
    return [...document.querySelectorAll("button")]
      .filter((button) => getComputedStyle(button).backgroundColor === strong)
      .map((button) => button.innerText.trim());
  });

const dayBefore = async (page: Page): Promise<void> => {
  await dayButton(page).click();
  await page.getByRole("button", { name: "Ayer", exact: true }).click();
  await expect(dayButton(page)).toHaveText("Martes 15/12");
};

const goesAndComes = async (page: Page): Promise<void> => {
  await signedIn(page, "/sales");
  await expect(dayButton(page)).toHaveText("Hoy · mié 16/12");
  const back = page.getByRole("button", { name: "Volver a hoy" });
  await expect(back).toHaveCount(0);
  expect(await strongOnes(page)).toEqual(["Cargar ventas en papel"]);
  const place = await paperButton(page).boundingBox();
  await dayBefore(page);
  expect(await paperButton(page).boundingBox()).toEqual(place);
  expect(await strongOnes(page)).toEqual(["Cargar ventas en papel"]);
  await back.press("Enter");
  await expect(dayButton(page)).toHaveText("Hoy · mié 16/12");
  await expect(back).toHaveCount(0);
  await expect(dayButton(page)).toBeFocused();
};

// The account as the server says it, but without the paper sales.
const withoutPaper = (page: Page): Promise<void> =>
  page.route("**/api/login/account", async (route) => {
    const response = await route.fetch();
    const account = (await response.json()) as { permissions: string[] };
    const permissions = account.permissions.filter((id) => id !== "sales.paper");
    await route.fulfill({ response, json: { ...account, permissions } });
  });

const cashIsStrong = async (page: Page): Promise<void> => {
  await withoutPaper(page);
  await signedIn(page, "/sales");
  await expect(cashButton(page)).toBeVisible();
  await expect(paperButton(page)).toHaveCount(0);
  expect(await strongOnes(page)).toEqual([(await cashButton(page).innerText()).trim()]);
};

test("RF-VE-12: another day and back to today, with the main button in its place", async ({ page }) => {
  await goesAndComes(page);
});

test("RF-VE-12: the filters in one line, over their list", async ({ page }) => {
  await signedIn(page, "/sales");
  const filters = page.getByRole("radiogroup", { name: "Filtrar las ventas" });
  await expect(filters).toBeVisible();
  const tops = await filters
    .getByRole("radio")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
});

test("RF-US-22: without «Ventas en papel», the cash register's button is the main one", async ({ page }) => {
  await cashIsStrong(page);
});

test.describe("on the phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("RF-VE-05 RF-VE-12: the same, with the main button in the bar", async ({ page }) => {
    await goesAndComes(page);
    await expect(page.locator("[data-action-bar]").getByRole("button")).toHaveText([
      "Cargar ventas en papel",
    ]);
    await expect(cashButton(page)).toBeVisible();
  });

  test("RF-US-22: without «Ventas en papel», the cash register's button is in the bar", async ({ page }) => {
    await cashIsStrong(page);
    await expect(page.locator("[data-action-bar] [data-shortcut='sales.cash']")).toBeVisible();
  });
});
