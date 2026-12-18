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
