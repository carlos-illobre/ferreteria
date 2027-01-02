// RF-LP-23 RF-LP-24: a product's row in its supplier's sheet, and «Está mal», from its own screen, from Productos and from Vender.
import { test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open } from "./open";
import { shot } from "./shot";

const openRow = async (page: Page): Promise<void> => {
  await page
    .getByText(/^En la planilla de/)
    .first()
    .click();
  await page.getByText("El precio que usamos").first().waitFor();
};

const openFile = async (page: Page, id = "p3"): Promise<void> => {
  await open(page, `/product/${id}`, { ready: "En la planilla de" });
};

test("the row in the product's screen", async ({ page }) => {
  await openFile(page);
  await openRow(page);
  await page.getByRole("button", { name: "Está mal" }).scrollIntoViewIfNeeded();
  await shot(page, "product-row");
});

test("RF-LP-24: saying that it is wrong, and the price in doubt", async ({ page }) => {
  await openFile(page);
  await openRow(page);
  await page.getByRole("button", { name: "Está mal" }).click();
  await page.getByRole("textbox", { name: /Qué está mal/ }).fill("En la factura vino a $ 8.400");
  await shot(page, "product-row-wrong");
  await page.getByRole("button", { name: "Avisar que está mal" }).click();
  await page.getByRole("button", { name: "Ya se corrigió" }).scrollIntoViewIfNeeded();
  await shot(page, "product-row-doubted");
});

test("RF-PR-12: with the eye closed it is not shown", async ({ page }) => {
  await openFile(page);
  await page.getByRole("button", { name: "Ocultar los importes" }).click();
  await page
    .getByText(/^En la planilla de/)
    .first()
    .click();
  await page.getByText("Tiene lo que cuesta").scrollIntoViewIfNeeded();
  await shot(page, "product-row-hidden");
});

test("the row in Vender, and the line in doubt", async ({ page }) => {
  await open(page, "/sell", { ready: "Llave ajustable" });
  await page
    .getByText(/^Llave ajustable/)
    .first()
    .click();
  await openRow(page);
  await page.getByRole("button", { name: "Está mal" }).click();
  await page.getByRole("button", { name: "Avisar que está mal" }).click();
  await page.getByRole("button", { name: "Ya se corrigió" }).waitFor();
  await page.getByRole("button", { name: "Cerrar", exact: true }).first().click();
  await page.getByText("Precio en duda", { exact: true }).first().waitFor();
  await shot(page, "sell-doubted");
});

test("the row in Productos, on the computer", async ({ page }) => {
  test.skip(isPhone());
  await open(page, "/catalog", { ready: "Llave ajustable" });
  await page
    .getByText(/^Llave ajustable/)
    .first()
    .click();
  await openRow(page);
  await shot(page, "catalog-row");
});
