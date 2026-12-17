// RF-CF-01, ADR-0031 §7: the look chosen on one device is the user's: another device, with nothing stored,
// opens with it.
import { expect, test, type Response } from "@playwright/test";
import { signedIn } from "./signedIn";

const isSaved = (mode: string) => (response: Response) =>
  response.url().endsWith("/api/settings/preferences") &&
  Boolean(response.request().postData()?.includes(`"colorMode":"${mode}"`));

test("RF-CF-01: la paleta y el modo elegidos llegan a otro dispositivo", async ({ page, browser }) => {
  await signedIn(page, "/settings");
  await page.getByRole("radio", { name: /Bosque/ }).click();
  const saved = page.waitForResponse(isSaved("dark"));
  await page.getByRole("button", { name: "Modo oscuro" }).click();
  await saved;

  const { baseURL } = test.info().project.use;
  const otherDevice = await browser.newContext({ baseURL: String(baseURL), serviceWorkers: "block" });
  const other = await otherDevice.newPage();
  await signedIn(other, "/sell");
  await expect(other.locator("html")).toHaveAttribute("data-palette", "forest");
  await expect(other.locator("html")).toHaveAttribute("data-theme", "dark");
  await otherDevice.close();
});
