// What the tests of the shortcuts share: the page with its keyboard on, a sale to work on, and what goes to the server.
import { expect, type Locator, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";
import { chooseMarkup } from "./markupSteps";

const keyboardIsOn = (page: Page): Promise<void> =>
  page.locator("[data-keyboard-said]").waitFor({ state: "attached" });

// The keyboard may be on before the screen has its data: until its buttons are there, their keys do nothing.
export const screenIsUp = async (page: Page, screen: string): Promise<void> => {
  await keyboardIsOn(page);
  await page.locator(`[data-shortcut^="${screen}."]`).first().waitFor({ state: "attached" });
};

export const openKeyboard = async (page: Page, path: string): Promise<void> => {
  await signedIn(page, path);
  await screenIsUp(page, path.split("/")[1] ?? "");
};

// The same person, some time after the key before: 120 ms is a key pressed twice by mistake; a second, on purpose.
export const pressAfter = async (page: Page, ms: number, key: string): Promise<void> => {
  await page.waitForTimeout(ms);
  await page.keyboard.press(key);
};

export const lines = (page: Page): Locator => page.locator("tbody tr");

// Added one by one: the last one is the first line. `name` is one of the invented products, whatever its case, and
// `query` says enough of it: the list imported by lists.spec.ts renames some in capitals and brings dozens more, and the
// finder shows five (RF-VE-14). One that is not there says so before the test's time ends.
export const addToSale = async (page: Page, query: string, name: RegExp): Promise<void> => {
  await page.getByPlaceholder("Buscá un producto para sumarlo").fill(query);
  const option = page.getByRole("option", { name }).first();
  await expect(option).toBeVisible();
  await option.click();
  await expect(lines(page).first()).toContainText(name);
};

// With its price: it can be charged.
export const addPriced = async (page: Page): Promise<void> => {
  await addToSale(page, "silicona acetica", /Silicona acética/);
  await chooseMarkup(page, 100);
  await expect(page.getByRole("button", { name: /^Cobrar \$/ })).toBeEnabled();
};

// What is saved from now on, in order; the server gets none of it.
export const refuseSaves = async (page: Page, delay = 0): Promise<string[]> => {
  const sent: string[] = [];
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    if (request.method() === "GET") return route.fallback();
    sent.push(`${new URL(request.url()).pathname} ${request.postData() ?? ""}`);
    await new Promise((done) => setTimeout(done, delay));
    return route.abort().catch(() => undefined);
  });
  return sent;
};
