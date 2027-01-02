// CU-13 RF-CO-02 RF-GE-09, ADR-0034 §9: the delivery note read in sight on the phone, with its own camera (deliveryNoteLive.spec.ts, the computer).
import { expect, test, type Page } from "@playwright/test";
import { useAiKey } from "./aiKey";
import { confirmIt, cut, openWith, seesItRead, shoot } from "./deliveryNoteSteps";
import { e2eConfirmedPhoneToken, e2ePreproductionPort } from "./e2eSession";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });
test.describe.configure({ mode: "serial" });

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, permissions: ["camera"] });

  const fits = (page: Page): Promise<boolean> =>
    page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

  test("RF-CO-02: en el celular, igual, con su cámara", async ({ page }) => {
    await openWith(page, "clave-paso", e2eConfirmedPhoneToken);
    await shoot(page);
    await seesItRead(page, "Confirmar y sumar");
    await expect(page.getByRole("button", { name: "Cambiar", exact: true }).first()).not.toHaveAttribute(
      "aria-disabled",
    );
    expect(await fits(page)).toBe(true);
  });

  test("RF-GE-09: en el celular, cortado, igual", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await openWith(page, "clave-cortada", e2eConfirmedPhoneToken);
    await shoot(page);
    await expect(page.getByText(cut)).toBeVisible();
    for (const name of ["Dejar lo leído", "Reintentar"])
      await expect(page.getByRole("button", { name })).toBeInViewport({ ratio: 1 });
    await expect(confirmIt(page)).toHaveAttribute("aria-disabled", "true");
    expect(await fits(page)).toBe(true);
    await page.getByRole("button", { name: "Dejar lo leído" }).click();
    await expect(confirmIt(page)).not.toHaveAttribute("aria-disabled");
    await useAiKey(page, { key: null });
  });
});
