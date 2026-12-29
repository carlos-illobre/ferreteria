// RF-US-13 Privacidad (/privacidad): the approved look of the public page, on the computer and the phone.
import { test } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await open(page, "/privacidad", { mode, ready: "consultas@ejemplo.com" });
    await shot(page, "privacy-default");
  });
}

// RF-RS-52 RF-CR-14: what it says of the salary receipts and of the ones sent by mail.
test("the salary receipts", async ({ page }) => {
  await open(page, "/privacidad", { ready: "consultas@ejemplo.com" });
  await page.getByRole("heading", { name: "Recibos de sueldo" }).evaluate((title) => title.scrollIntoView());
  await shot(page, "privacy-salaries");
});
