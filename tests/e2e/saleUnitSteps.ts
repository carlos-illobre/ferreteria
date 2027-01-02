// CU-09 RF-VE-18: choosing what a product is sold by, on any screen, and the product of these tests back as every other one finds it.
import { expect, type Locator, type Page, test } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";

export const name = /Cemento de contacto/;
export const unitButton = (page: Page): Locator => page.getByRole("button", { name: /^Se vende por/ });
export const question = (page: Page): Locator =>
  page.getByRole("dialog", { name: "¿Cuánto trae lo que dice la lista?" });
export const box = (page: Page): Locator => question(page).getByRole("textbox");
export const pick = async (page: Page, unit: string): Promise<void> => {
  await unitButton(page).click();
  await page.getByRole("radio", { name: unit }).click();
};

interface Row {
  id: string;
  name: string;
  unit: string | null;
  stock: number | null;
}
export const row = async (page: Page): Promise<Row> => {
  const answer = await page.request.get("/api/catalog/changes?since=0");
  const { rows } = (await answer.json()) as { rows: Row[] };
  return rows.find((one) => name.test(one.name)) as Row;
};
export const post = async (page: Page, path: string, data: object): Promise<void> => {
  const { baseURL } = test.info().project.use;
  const answer = await page.request.post(path, {
    data,
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(baseURL),
    },
  });
  expect(answer.ok()).toBe(true);
};
// By units, and 7 of them, as every other test finds it.
export const asItWas = async (page: Page): Promise<void> => {
  const { id } = await row(page);
  await post(page, "/api/product/unit", { productId: id, unit: null, content: null });
  await post(page, "/api/count/save", { productId: id, quantity: 7, unit: null });
};
