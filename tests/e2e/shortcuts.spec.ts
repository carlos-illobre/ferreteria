// CU-24 part B, «Flujo — cambiar un atajo» (RF-TE-26, RF-AU-19): with a browser's own keys and the real server: a key
// changed stays for the person, only with the keyboard, and Actividad says which action it is.
import { expect, test } from "@playwright/test";
import { signedIn } from "./signedIn";

test("RF-TE-26: cambiar una tecla con el teclado solo, y queda al volver a entrar", async ({ page }) => {
  await signedIn(page, "/settings");
  await page.getByRole("button", { name: "Atajos de teclado" }).click();
  const change = page.getByRole("button", { name: "Cambiar la tecla de «Cobrar»" });
  await change.focus();
  await page.keyboard.press("Enter");
  // Alt + D would leave for the browser's address bar: it says so and waits for another.
  await page.keyboard.press("Alt+d");
  await expect(page.getByRole("alert")).toHaveText("Alt + D la usa el navegador; elegí otra.");
  // «Cómo paga» has it: with the cursor on the offer, Enter changes them.
  await page.keyboard.press("Alt+g");
  await expect(page.getByRole("button", { name: "Cambiarlas de lugar" })).toBeFocused();
  const saved = page.waitForResponse((response) => response.url().endsWith("/api/settings/shortcuts"));
  await page.keyboard.press("Enter");
  expect((await saved).status()).toBe(200);
  await expect(change).toBeFocused();
  await page.reload();
  const row = page.getByRole("listitem").filter({ hasText: "Cobrar" });
  await expect(row.locator("kbd")).toHaveText(["Alt", "G"]);

  // Actividad: the action by its name and its screen.
  await page.goto("/audit");
  await page.getByText("Cambió sus atajos de teclado").first().click();
  await expect(page.getByText("Cobrar, en Vender")).toBeVisible();
  await expect(page.getByText("Cómo paga, en Vender")).toBeVisible();

  await page.goto("/shortcuts");
  await page.getByRole("button", { name: "Volver todo a como viene" }).click();
  await expect(row.locator("kbd")).toHaveText(["Alt", "P"]);
});
