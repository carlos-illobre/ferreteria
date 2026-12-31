// CU-09 RF-VE-15: a sale ready to be charged, what was sent of it and what the server has.
import { expect, type Locator, type Page } from "@playwright/test";
import { chargeWindow } from "./confirmCharge";
import { e2eToken } from "./e2eSession";
import { signedIn } from "./signedIn";
import { chooseMarkup } from "./markupSteps";

export interface Sent {
  body: { lines: unknown[] };
  key: string | undefined;
}
export const finder = "Buscá un producto para sumarlo";
// Counted at once when it must not be there: it goes away by itself, and a retried toHaveCount(0) would pass after it.
export const done = (page: Page): Locator => page.getByText(/^Cobrado ·/);
export const button = (page: Page): Locator => page.getByRole("button", { name: /^Cobrar \$ [1-9]/ });
export const yes = (page: Page): Locator =>
  chargeWindow(page).getByRole("button", { name: "Cobrar", exact: true });
export const lines = (page: Page): Locator => page.locator("tbody tr");
export const add = async (page: Page, words: string, name: RegExp): Promise<void> => {
  await page.getByPlaceholder(finder).fill(words);
  await page.getByRole("option", { name }).first().click();
};
export const sale = async (page: Page, token = e2eToken): Promise<void> => {
  await signedIn(page, "/sell", token);
  await add(page, "cable", /Cable unipolar/);
  await chooseMarkup(page, 100);
};
export const sent = (page: Page): Sent[] => {
  const all: Sent[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/sell/charge"))
      all.push({ body: r.postDataJSON() as Sent["body"], key: r.headers()["idempotency-key"] });
  });
  return all;
};
export const sold = (page: Page): Promise<number> =>
  page.evaluate(async () => {
    const { day } = (await (await fetch("/api/sales/sales")).json()) as { day: { sales: unknown[] } };
    return day.sales.length;
  });
export const hold = async (page: Page, ms: number, key = "Enter"): Promise<void> => {
  for (let t = 0; t < ms; t += 40) {
    await page.keyboard.down(key);
    await page.waitForTimeout(40);
  }
  await page.keyboard.up(key);
};

// Clicks so many milliseconds one after the other, where something is now.
export const clicksOver = async (page: Page, target: Locator, gaps: number[]): Promise<void> => {
  const box = await target.boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  for (const ms of gaps) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(ms);
  }
};
