// RF-TE-26: a key the person changes is never lost to the keys the server had before: neither an answer that arrives late,
// nor coming back to the screen with the change still not saved.
import { expect, type Page, test } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { signedIn } from "./signedIn";

const PATH = "/api/settings/shortcuts";
const keyOf = (page: Page, action: string): ReturnType<Page["locator"]> =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: `Cambiar la tecla de «${action}»` }) })
    .locator("kbd");

const changeKey = async (page: Page, action: string, key: string): Promise<void> => {
  await page.getByRole("button", { name: `Cambiar la tecla de «${action}»` }).click();
  await page.keyboard.press(`Alt+${key.toLowerCase()}`);
  await expect(keyOf(page, action)).toHaveText(["Alt", key]);
};

// The factory's keys again, also when a test fails: the others press them.
test.afterEach(async ({ page }) => {
  const reset = await page.request.post(PATH, {
    data: { choices: [] },
    headers: {
      "Idempotency-Key": crypto.randomUUID(),
      "X-Api-Version": String(apiVersion),
      Origin: String(test.info().project.use.baseURL),
    },
  });
  expect(reset.ok()).toBe(true);
});

test("an answer asked for before the change and late does not undo it, and the next change keeps both", async ({
  page,
}) => {
  // The screen asks for the keys, and so does the keyboard, which is loaded here once the screen is open: its answer, asked
  // for before the change, comes after it.
  const screen = page.getByRole("button", { name: "Cambiar la tecla de «Cobrar»" });
  await page.route(
    "**/KeyboardLayer-*.js",
    async (route) => {
      await screen.waitFor();
      await route.continue();
    },
    { times: 1 },
  );
  const late: (() => Promise<void>)[] = [];
  let asked = 0;
  await page.route(`**${PATH}`, async (route) => {
    if (route.request().method() !== "GET") return route.continue();
    asked += 1;
    const isFirst = asked === 1;
    const response = await route.fetch();
    if (isFirst) return route.fulfill({ response });
    late.push(() => route.fulfill({ response }));
  });
  await signedIn(page, "/shortcuts");
  await expect.poll(() => late.length).toBe(1);
  await changeKey(page, "Cobrar", "K");
  await Promise.all(late.map((answer) => answer()));
  await page.waitForTimeout(300);
  await expect(keyOf(page, "Cobrar")).toHaveText(["Alt", "K"]);
  const saved = page.waitForResponse((one) => one.url().endsWith(PATH) && one.request().method() === "POST");
  await changeKey(page, "Escanear", "Y");
  await saved;
  await page.unroute(`**${PATH}`);
  await page.reload();
  await expect(keyOf(page, "Cobrar")).toHaveText(["Alt", "K"]);
  await expect(keyOf(page, "Escanear")).toHaveText(["Alt", "Y"]);
});

test("RF-GE-02: a change that could not be saved is still there on coming back, and «Reintentar» saves it", async ({
  page,
}) => {
  await signedIn(page, "/settings");
  await page.getByRole("button", { name: "Atajos de teclado" }).click();
  await page.route(`**${PATH}`, (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 429, json: { code: "too_many", message: "x" } })
      : route.continue(),
  );
  await changeKey(page, "Cobrar", "K");
  await expect(page.getByText("No se pudieron guardar tus atajos")).toBeVisible();
  await page.goBack();
  await expect(page.getByText("Cómo se ve")).toBeVisible();
  const again = page.waitForResponse((one) => one.url().endsWith(PATH));
  await page.getByRole("button", { name: "Atajos de teclado" }).click();
  await again;
  await expect(keyOf(page, "Cobrar")).toHaveText(["Alt", "K"]);
  await page.unroute(`**${PATH}`);
  await page.getByRole("button", { name: "Reintentar" }).click();
  await expect(page.getByText("Se guardaron tus atajos")).toBeVisible();
  await page.reload();
  await expect(keyOf(page, "Cobrar")).toHaveText(["Alt", "K"]);
});
