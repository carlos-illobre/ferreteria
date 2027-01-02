// CU-13 RF-CO-10: the lines of a delivery note without the supplier's code: the product most like what was read comes to be checked, and of
// several, one is picked with a tap or with the arrows, on the computer and on the phone; the one picked is what enters the stock.
import { expect, test, type Page } from "@playwright/test";
import { useAiKey } from "./aiKey";
import { confirmIt, openWith, shoot, upload } from "./deliveryNoteSteps";
import { e2eConfirmedPhoneToken, e2eConfirmedToken, e2ePreproductionPort } from "./e2eSession";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });
test.describe.configure({ mode: "serial" });

const choosesThem = async (page: Page, pick: (name: RegExp) => Promise<void>): Promise<void> => {
  await expect(page.getByText("Se leyeron 3 renglones · revisalos")).toBeVisible();
  await expect(page.getByText("Para revisar")).toHaveCount(1);
  const some = page.getByRole("group", { name: "Parecidos a «CINTA TORNILLO»" });
  await expect(some.getByRole("button")).toHaveCount(2);
  await pick(/^Cinta aisladora/);
  await expect(some).toHaveCount(0);
  await page.getByRole("button", { name: "Cambiar: CINTA TORNILLO" }).click();
  await expect(some).toBeVisible();
  await pick(/^Cinta aisladora/);
  await page.getByRole("button", { name: "No es ese: TORN. AUTOPERF 8X1" }).click();
  await page
    .getByRole("group", { name: "Parecidos a «TORN. AUTOPERF 8X1»" })
    .getByRole("button", { name: /^Tornillo autoperforante/ })
    .click();
  await expect(page.getByText("Para revisar")).toHaveCount(0);
};

test("RF-CO-10: en la compu, se elige entre los parecidos y entra al stock el elegido", async ({ page }) => {
  await openWith(page, "clave-parecido", e2eConfirmedToken);
  await upload(page);
  await choosesThem(page, async (name) => {
    await page
      .getByRole("group", { name: "Parecidos a «CINTA TORNILLO»" })
      .getByRole("button", { name })
      .focus();
    await page.keyboard.press("Enter");
    // The cursor goes on from the quantity of its line.
    await expect(page.locator("tr", { hasText: "CINTA TORNILLO" }).locator(":focus")).toHaveAccessibleName(
      "Más",
    );
  });
  const saving = page.waitForRequest((request) => request.url().endsWith("/api/receive/save"));
  await confirmIt(page).click();
  const { lines } = (await saving).postDataJSON() as { lines: { productId: string; quantity: number }[] };
  expect(lines.map(({ quantity }) => quantity)).toEqual([2, 10, 1]);
  const [screws, tape] = lines.map(({ productId }) => productId);
  expect([typeof screws, typeof tape, screws === tape]).toEqual(["string", "string", false]);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, permissions: ["camera"] });

  test("RF-CO-10: en el celular, igual", async ({ page }) => {
    await openWith(page, "clave-parecido", e2eConfirmedPhoneToken);
    await shoot(page);
    await choosesThem(page, (name) =>
      page.getByRole("group", { name: "Parecidos a «CINTA TORNILLO»" }).getByRole("button", { name }).tap(),
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await useAiKey(page, { key: null });
  });
});
