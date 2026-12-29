// CU-06 RF-VE-14: Productos searches as Vender does, with the real server, and draws a long list a few rows at a time: the
// arrows and the scroll never get to its end, on the computer and on the phone.
import { gzipSync } from "node:zlib";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

const COUNT = 300;

// The whole catalog with invented screws after its own products.
const manyScrews = async (page: Page): Promise<void> => {
  await page.route("**/api/catalog/full", async (route) => {
    const changes = await (await page.request.get("/api/catalog/changes?since=0&sellers=")).json();
    const [first] = changes.rows;
    const screws = Array.from({ length: COUNT }, (_, index) => {
      const name = `Tornillo inventado ${String(index).padStart(3, "0")}`;
      return { ...first, id: `screw-${index}`, name, brand: "", code: "", searchText: name.toLowerCase() };
    });
    const { databaseId, version, bestSellers } = changes;
    const body = gzipSync(
      JSON.stringify({ databaseId, version, bestSellers, rows: [...changes.rows, ...screws] }),
    );
    await route.fulfill({ status: 200, headers: { "Content-Type": "application/gzip" }, body });
  });
};

const rows = (page: Page): Locator => page.locator("tbody tr");
const names = (page: Page): Locator => page.locator("tbody [data-mark-main]");

test("RF-VE-14: las mismas palabras, los mismos productos y en el mismo orden que en Vender", async ({
  page,
}) => {
  await signedIn(page, "/sell");
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill("mm");
  await expect(page.getByRole("option").first()).toContainText("Disco de corte Norton");
  const found = await page.getByRole("option").locator("mark").first().locator("..").innerText();
  await page.goto("/catalog");
  const search = page.getByPlaceholder("Buscá por nombre, marca o código");
  await search.fill("mm");
  await expect(names(page).first()).toHaveText(found);
  // A plural finds the singular, and says which letters.
  await search.fill("cables unipolares");
  await expect(names(page).first()).toContainText("Cable unipolar");
  await expect(names(page).first().locator("mark")).toHaveText(["Cable", "unipolar"]);
});

test("RF-VE-14: en la computadora, con las flechas y al bajar aparecen todos; otra búsqueda empieza de arriba", async ({
  page,
}) => {
  await manyScrews(page);
  await signedIn(page, "/catalog");
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  const search = page.getByPlaceholder("Buscá por nombre, marca o código");
  await search.fill("inventado");
  await expect(page.getByText(`${COUNT} de `)).toBeVisible();
  await expect(rows(page)).toHaveCount(60);
  // As fast as a held key repeats.
  for (let step = 0; step < 75; step += 1) await page.keyboard.press("ArrowDown", { delay: 33 });
  await expect(page.locator("tr[data-marked]")).toContainText("Tornillo inventado 074");
  await expect(page.locator("tr[data-marked]")).toBeInViewport();
  // As far as the scroll bar goes, again and again.
  const last = rows(page).filter({ hasText: `Tornillo inventado ${COUNT - 1}` });
  await expect(async () => {
    await rows(page).last().scrollIntoViewIfNeeded();
    await expect(last).toBeVisible({ timeout: 100 });
  }).toPass();
  await expect(rows(page)).toHaveCount(COUNT);
  await search.fill("tornillo inventado");
  await expect(rows(page).first()).toContainText("Tornillo inventado 000");
  await expect(rows(page).first()).toBeInViewport();
  await expect(rows(page)).toHaveCount(60);
});

test("RF-VE-14: en el celular, igual", async ({ browser }) => {
  const phone = await (await phoneContext(browser)).newPage();
  await manyScrews(phone);
  await signedIn(phone, "/catalog", e2ePhoneToken);
  await phone.getByPlaceholder("Buscá un producto").fill("inventados");
  // Not by its role: the photo of each one is another button with its name.
  const items = phone.locator("[data-mark]").filter({ hasText: "Tornillo inventado" });
  await expect(items).toHaveCount(60);
  await expect(items.first().locator("mark")).toHaveText(["inventado"]);
  await expect(async () => {
    await items.last().scrollIntoViewIfNeeded();
    await expect(items).toHaveCount(COUNT, { timeout: 100 });
  }).toPass();
  await phone.getByPlaceholder("Buscá un producto").fill("tornillo");
  await expect(items.first()).toBeInViewport();
  await phone.context().close();
});
