// CU-06 RF-VE-01: Productos on the computer: the side card is there only with a product chosen, and the list takes the
// whole width without it. The card coming in changes nothing of what the person was doing.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { manyScrews } from "./manyScrews";
import { press } from "./keyboardSteps";
import { openKeyboard, pressAfter, refuseSaves } from "./shortcutsPage";
import { signedIn } from "./signedIn";

const search = (page: Page): Locator => page.getByPlaceholder("Buscá por nombre, marca o código");
const side = (page: Page): Locator => page.getByRole("complementary").filter({ hasText: "Ver la ficha" });
const rows = (page: Page): Locator => page.locator("tbody tr");
const widthOf = async (item: Locator): Promise<number> => (await item.boundingBox())?.width ?? 0;
const freeAtRight = (page: Page): Promise<number> =>
  page.locator("#catalog-table").evaluate((table) => innerWidth - table.getBoundingClientRect().right);

test("RF-VE-01: sin producto elegido no hay tarjeta al costado; al elegir uno aparece y la búsqueda sigue igual", async ({
  page,
}) => {
  await signedIn(page, "/catalog");
  await expect(rows(page).first()).toBeVisible();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  expect(await freeAtRight(page)).toBeLessThan(60);
  const wide = await widthOf(page.locator("#catalog-table"));
  await search(page).fill("silicona");
  await search(page).evaluate((box: HTMLInputElement) => box.setSelectionRange(3, 3));
  await search(page).evaluate((box) => box.setAttribute("data-same-box", ""));
  // As the click of the mouse does, without taking the cursor out of the box.
  await rows(page)
    .first()
    .evaluate((row: HTMLElement) => row.click());
  await expect(side(page)).toContainText("Silicona acética");
  expect(await widthOf(page.locator("#catalog-table"))).toBeLessThan(wide - 300);
  await expect(search(page)).toHaveValue("silicona");
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveAttribute("data-same-box", "");
  expect(await search(page).evaluate((box: HTMLInputElement) => box.selectionStart)).toBe(3);
  // Nothing found: nothing to show there. The product comes back with the list.
  await search(page).fill("zzzz");
  await expect(page.getByText("No encontramos «zzzz»")).toBeVisible();
  await expect(page.getByRole("complementary")).toHaveCount(0);
  await search(page).fill("silicona");
  await expect(side(page)).toContainText("Silicona acética");
});

// From the start of the list and halfway down it: the browser itself holds the rows only once it is scrolled.
for (const place of [4, 30])
  test(`RF-VE-01: al elegir el producto ${place + 1} de la lista, aparece la tarjeta y su renglón sigue a la vista`, async ({
    page,
  }) => {
    await manyScrews(
      page,
      " de acero cincado con cabeza hexagonal y arandela incorporada para chapa y madera",
    );
    await signedIn(page, "/catalog");
    await search(page).fill("inventado");
    const chosen = rows(page).nth(place);
    await expect(chosen).toContainText("Tornillo inventado");
    // Only its top is in sight, at the end of the list.
    await chosen.evaluate((row) => {
      const box = row.closest("table")?.parentElement as HTMLElement;
      box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().bottom + 40;
    });
    const name = chosen.locator("[data-mark-main]");
    const taken = await chosen.evaluate((row) => row.getBoundingClientRect().height);
    await chosen.evaluate((row: HTMLElement) => row.click());
    await expect(side(page)).toBeVisible();
    expect(await chosen.evaluate((row) => row.getBoundingClientRect().height)).toBeGreaterThan(taken);
    await expect(chosen).toHaveClass(/isOpen/);
    await expect(name).toBeInViewport({ ratio: 1 });
    await expect(rows(page).first()).not.toBeInViewport({ ratio: 1 });
  });

test("RF-VE-01 RF-TE-04 RF-TE-21: con el teclado: Enter trae la tarjeta, las flechas siguen por la lista y sus letras andan", async ({
  page,
}) => {
  await openKeyboard(page, "/catalog");
  await expect(rows(page).nth(3)).toBeVisible();
  await press(page, "ArrowDown", "ArrowDown", "Enter");
  const second = rows(page).nth(1);
  await expect(second).toHaveClass(/isOpen/);
  await expect(second).toHaveAttribute("data-marked", "");
  await expect(side(page)).toBeVisible();
  await press(page, "ArrowDown");
  await expect(rows(page).nth(2)).toHaveAttribute("data-marked", "");
  // The order is the other tests' too.
  await refuseSaves(page);
  await pressAfter(page, 700, "Alt+u");
  await expect(page.getByText(/^Se sumó «.* al pedido en borrador de ERPA/)).toBeVisible();
  await pressAfter(page, 700, "Alt+p");
  await expect(page).toHaveURL(/\/sell$/);
  await expect(page.getByRole("textbox", { name: "Cantidad" })).toHaveValue("1");
});
