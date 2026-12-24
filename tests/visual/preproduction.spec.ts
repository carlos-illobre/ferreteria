// RF-CF-21 CU-23: the approved look of the band of preproduction, on top of a framed screen and of Ingreso (the mock
// backend says the environment from ?ambiente=preproduccion, as the server says it with the account).
import { test } from "@playwright/test";
import { open } from "./open";
import { shot } from "./shot";

for (const mode of ["light", "dark"] as const) {
  test(`a framed screen, ${mode}`, async ({ page }) => {
    await open(page, "/sell?ambiente=preproduccion", { mode, ready: "Preproducción" });
    await shot(page, "preproduction-sell");
  });
}

test("Ingreso, signed in", async ({ page }) => {
  await open(page, "/?ambiente=preproduccion", { ready: "Preproducción" });
  await shot(page, "preproduction-login");
});
