// The secrets screen in the end-to-end tests (P-23, RF-CF-16): opened signed in, a key typed and tried, and whether
// the tab's storage holds it (ADR-0049 §3.1).
import { expect, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

export const KEY = "github_pat_inventado1234";

export const opened = async (page: Page, token?: string): Promise<string[]> => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await signedIn(page, "/secrets", token);
  await expect(page.getByText("Pedidos de lectores", { exact: true })).toBeVisible();
  return errors;
};

export const tryKey = async (page: Page, value: string): Promise<void> => {
  const field = page.getByLabel("La clave", { exact: true });
  await field.fill(value);
  await expect(field).toHaveValue(value);
  await page.getByRole("button", { name: "Probar y guardar" }).click();
};

export const deviceHolds = (page: Page, value: string): Promise<boolean> =>
  page.evaluate(
    (key) =>
      JSON.stringify({ ...localStorage }).includes(key) ||
      JSON.stringify({ ...sessionStorage }).includes(key),
    value,
  );
