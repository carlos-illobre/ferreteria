// RNF-29 CU-01 (S4 UI-17): «Salir» in one tab closes the session of the whole browser: another tab open on a screen
// leaves at once too, and shows nothing more of what the person saw. With the eighth invented account (Procesos only),
// whose session no later walk uses: it really signs out.
import { expect, test } from "@playwright/test";
import { e2eProcessesViewToken } from "./e2eSession";
import { signedIn } from "./signedIn";

test("S4 UI-17: «Salir» en una pestaña saca también a la otra", async ({ context }) => {
  const [one, other] = [await context.newPage(), await context.newPage()];
  await signedIn(one, "/processes", e2eProcessesViewToken);
  await signedIn(other, "/processes", e2eProcessesViewToken);
  await expect(other.getByRole("heading", { name: "Procesos", level: 1 })).toBeVisible();
  await one
    .getByRole("button", { name: /usuario8/i })
    .first()
    .click();
  await one.getByRole("menuitem", { name: "Salir" }).click();
  await expect(other.getByText("Entrá con tu celular")).toBeVisible();
  await expect(other.getByRole("heading", { name: "Procesos", level: 1 })).toHaveCount(0);
});
