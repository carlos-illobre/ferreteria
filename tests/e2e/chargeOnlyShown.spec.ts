// CU-09 RF-VE-15: what is charged is what the window showed, once, and only if somebody said yes to it.
import { expect, test } from "@playwright/test";
import { add, button, clicksOver, done, hold, sale, sent, sold, yes } from "./chargeSteps";
import { chargeWindow, confirmCharge } from "./confirmCharge";
import { scan, watchScans } from "./scanTyped";

for (const key of ["Enter", "Space"])
  test(`${key} held for two seconds on «Cobrar» only asks`, async ({ page }) => {
    await sale(page);
    await button(page).focus();
    await hold(page, 2000, key);
    await page.waitForTimeout(300);
    await expect(chargeWindow(page)).toBeVisible();
    expect(await done(page).count()).toBe(0);
  });

test("a double click (a triple one too) where «Cobrar» of the window comes, only ask", async ({ page }) => {
  await sale(page);
  await button(page).dblclick({ delay: 40 });
  // The second click falls outside of the window that came: it does not close it.
  await expect(chargeWindow(page)).toBeVisible();
  await clicksOver(page, yes(page), [700]);
  await expect(chargeWindow(page)).toBeVisible();
  expect(await done(page).count()).toBe(0);
});

test("Enter twice in a row, and late arrows, only ask", async ({ page }) => {
  await sale(page);
  await button(page).focus();
  for (const k of ["Enter", "Enter", "ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Enter"])
    await page.keyboard.press(k);
  await page.waitForTimeout(700);
  expect(await done(page).count()).toBe(0);
});

test("opened with the mouse, a reader's Enter does not say yes", async ({ page }) => {
  await watchScans(page);
  await sale(page);
  await button(page).click();
  await page.waitForTimeout(700);
  await scan(page, "7791234567890");
  await page.waitForTimeout(400);
  expect(await done(page).count()).toBe(0);
});

test("the cursor lost with a click on its text: Enter does not say yes", async ({ page }) => {
  await sale(page);
  await button(page).click();
  await page.waitForTimeout(700);
  await chargeWindow(page).getByText("Cómo paga").click();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  expect(await done(page).count()).toBe(0);
});

test("two clicks on the yes: one sale in the server, the one shown; a lost answer and «Reintentar» do not repeat it", async ({
  page,
}) => {
  await sale(page);
  const all = sent(page);
  const before = await sold(page);
  await page.route(
    "**/api/sell/charge",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await button(page).click();
  const title = await chargeWindow(page).getByRole("heading").textContent();
  await page.waitForTimeout(650);
  await yes(page).dblclick();
  await expect(done(page)).toHaveCount(1);
  expect(title).toContain(((await done(page).textContent()) ?? "?").replace("Cobrado · ", ""));
  await page.getByRole("button", { name: "Reintentar" }).click({ timeout: 15_000 });
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
  await expect.poll(() => sold(page)).toBe(before + 1);
  await expect.poll(() => all.length).toBe(2);
  expect(new Set(all.map((o) => o.key)).size).toBe(1);
});

test("«Deshacer» of the sale before, with the window open: what is charged is what it shows then", async ({
  page,
}) => {
  await sale(page);
  const all = sent(page);
  await button(page).click();
  await confirmCharge(page);
  await expect(done(page)).toBeVisible();
  await add(page, "norton", /Norton/);
  const missing = page.getByRole("radio", { name: /^100/ });
  if (await missing.count()) await missing.first().click();
  await button(page).click();
  const first = await chargeWindow(page).getByRole("heading").textContent();
  await page.getByRole("button", { name: "Deshacer" }).dispatchEvent("click");
  await expect(chargeWindow(page).getByRole("heading")).not.toHaveText(first ?? "");
  await expect(chargeWindow(page).getByText("La venta cambió")).toBeVisible();
  await yes(page).dispatchEvent("click");
  await page.waitForTimeout(100);
  await expect(chargeWindow(page)).toBeVisible();
  await page.waitForTimeout(650);
  await yes(page).click();
  await expect.poll(() => all.length, { timeout: 8000 }).toBe(1);
  expect(all[0]?.body.lines).toHaveLength(1);
});
