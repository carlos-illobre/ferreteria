// CU-10 RF-VE-05 RF-VE-12 RF-US-22, docs/ux/lineamientos.md «Ventas del día»: the day in one visible button, the main button
// always in its place, and the cash register to open as strong as it, on the computer and on the phone.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectReadable, expectWhole, inLargeText } from "./largeTextMeasure";
import { signedIn } from "./signedIn";

const dayButton = (page: Page): Locator => page.getByRole("button", { name: "Ver otro día" });
const paperButton = (page: Page): Locator => page.getByRole("button", { name: "Cargar ventas en papel" });
const cashButton = (page: Page): Locator => page.locator("[data-shortcut='sales.cash']");

// The labels of the buttons in sight with the main one's colour (the bands' ones, folded, are not).
const strongOnes = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const sample = document.body.appendChild(document.createElement("i"));
    sample.style.background = "var(--action)";
    const strong = getComputedStyle(sample).backgroundColor;
    sample.remove();
    const isSeen = (button: HTMLElement): boolean => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    };
    return [...document.querySelectorAll("button")]
      .filter((button) => getComputedStyle(button).backgroundColor === strong && isSeen(button))
      .map((button) => button.innerText.trim());
  });

const dayBefore = async (page: Page): Promise<void> => {
  await dayButton(page).click();
  await page.getByRole("button", { name: "Ayer", exact: true }).click();
  await expect(dayButton(page)).toHaveText("Martes 15/12");
};

const goesAndComes = async (page: Page): Promise<void> => {
  await cashOpen(page);
  await signedIn(page, "/sales");
  await expect(dayButton(page)).toHaveText("Hoy · mié 16/12");
  const back = page.getByRole("button", { name: "Volver a hoy" });
  await expect(back).toHaveCount(0);
  expect(await strongOnes(page)).toEqual(["Cargar ventas en papel"]);
  const place = await paperButton(page).boundingBox();
  await dayBefore(page);
  expect(await paperButton(page).boundingBox()).toEqual(place);
  // That day's cash register was not opened.
  expect((await strongOnes(page)).sort()).toEqual(["Abrir la caja", "Cargar ventas en papel"]);
  await back.press("Enter");
  await expect(dayButton(page)).toHaveText("Hoy · mié 16/12");
  await expect(back).toHaveCount(0);
  await expect(dayButton(page)).toBeFocused();
};

// The account as the server says it, but without the paper sales.
const withoutPaper = async (page: Page): Promise<void> => {
  await page.route("**/api/login/account", async (route) => {
    const response = await route.fetch();
    const account = (await response.json()) as { permissions: string[] };
    const permissions = account.permissions.filter((id) => id !== "sales.paper");
    await route.fulfill({ response, json: { ...account, permissions } });
  });
};

// The day with its cash register open, whatever another test did with it.
const cashOpen = async (page: Page): Promise<void> => {
  await page.route("**/api/sales/sales", async (route) => {
    const response = await route.fetch();
    const data = (await response.json()) as { day: object };
    const opening = { time: "08:30", change: 25_000 };
    await route.fulfill({ response, json: { ...data, day: { ...data.day, opening, close: null } } });
  });
};

// Not open yet.
const cashToOpen = async (page: Page): Promise<void> => {
  await page.route("**/api/sales/sales", async (route) => {
    const response = await route.fetch();
    const data = (await response.json()) as { day: object };
    await route.fulfill({ response, json: { ...data, day: { ...data.day, opening: null, close: null } } });
  });
};

const cashIsStrong = async (page: Page): Promise<void> => {
  await withoutPaper(page);
  await cashOpen(page);
  await signedIn(page, "/sales");
  await expect(cashButton(page)).toBeVisible();
  await expect(paperButton(page)).toHaveCount(0);
  expect(await strongOnes(page)).toEqual(["Cerrar la caja"]);
};

test("RF-VE-12: another day and back to today, with the main button in its place", async ({ page }) => {
  await goesAndComes(page);
});

test("RF-VE-13: «Abrir la caja» is a main button too", async ({ page }) => {
  await cashToOpen(page);
  await signedIn(page, "/sales");
  await expect(cashButton(page)).toHaveText("Abrir la caja");
  expect((await strongOnes(page)).sort()).toEqual(["Abrir la caja", "Cargar ventas en papel"]);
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

test("lineamientos «Poco lugar»: another day, with the browser's zoom: nothing cut", async ({ page }) => {
  await signedIn(page, "/sales");
  await dayBefore(page);
  for (const [width, height] of [
    [1242, 590],
    [1093, 520],
    [911, 433],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.mouse.move(width - 2, 4);
    await expectWhole(page);
  }
});

test("RF-CF-28: another day, with large text: nothing small nor cut", async ({ page }) => {
  await inLargeText(page);
  await signedIn(page, "/sales");
  await dayBefore(page);
  await page.mouse.move(1364, 4);
  await expectReadable(page);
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

  test("RF-VE-13: the change of the cash register never breaks between «$» and its number", async ({
    page,
  }) => {
    await cashOpen(page);
    await signedIn(page, "/sales");
    await expect(page.getByText(/caja abierta desde las 08:30/)).toHaveText(/cambio \$\u00a025\.000$/, {
      useInnerText: true,
    });
  });

  test("RF-US-22: without «Ventas en papel», the cash register's button is in the bar", async ({ page }) => {
    await cashIsStrong(page);
    await expect(page.locator("[data-action-bar] [data-shortcut='sales.cash']")).toBeVisible();
  });
});
