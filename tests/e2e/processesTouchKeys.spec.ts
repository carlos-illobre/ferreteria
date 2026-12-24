// CU-22 RF-PN-16 RF-PN-18 (ADR-0051 §9): Procesos on the phone, with taps and two fingers, and with the keyboard alone.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken } from "./e2eSession";
import { signedIn } from "./signedIn";
import { create, element } from "./processesSteps";

// Two fingers apart, from the middle of the drawing: the browser's own touch events (Chrome DevTools Protocol).
const pinchOut = async (page: Page): Promise<void> => {
  const box = await page.getByRole("group", { name: "Dibujo del diagrama" }).boundingBox();
  if (!box) throw new Error("no canvas");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", gap: number): Promise<unknown> =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        type === "touchEnd"
          ? []
          : [
              { x: x - gap, y, id: 1 },
              { x: x + gap, y, id: 2 },
            ],
    });
  await touch("touchStart", 30);
  for (const gap of [45, 60, 75, 90]) await touch("touchMove", gap);
  await touch("touchEnd", 90);
};

const widthOf = async (locator: ReturnType<Page["getByRole"]>): Promise<number> =>
  (await locator.boundingBox())?.width ?? 0;

test("RF-PN-16: en el celular, con toques y dos dedos", async ({ browser }) => {
  const { baseURL } = test.info().project.use;
  const phone = await browser.newContext({
    baseURL: String(baseURL),
    serviceWorkers: "block",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: "es-AR",
  });
  const page = await phone.newPage();
  await signedIn(page, "/processes", e2ePhoneToken);
  await page.getByRole("button", { name: /^Recepción de mercadería/ }).tap();
  await page.getByRole("button", { name: "Editar" }).tap();
  const start = element(page, /^Evento de inicio/).first();
  await start.waitFor();
  await start.tap();
  await page.getByRole("button", { name: "Agregar una tarea después" }).tap();
  await expect(page.getByText("Sin guardar")).toBeVisible();
  const before = await widthOf(start);
  await pinchOut(page);
  await expect.poll(() => widthOf(start)).toBeGreaterThan(before * 1.3);
  await page.getByRole("button", { name: "Guardar", exact: true }).tap();
  await expect(page.getByText("Listo: se guardó el diagrama.")).toBeVisible();
  await phone.close();
});

const focusedLabel = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const focused = document.activeElement;
    return focused ? (focused.getAttribute("aria-label") ?? focused.textContent.trim()) : "";
  });

// Tab until the element named so has the focus, as someone with the keyboard alone gets there.
const tabTo = async (page: Page, label: RegExp): Promise<void> => {
  for (let presses = 0; presses < 40 && !label.test(await focusedLabel(page)); presses += 1)
    await page.keyboard.press("Tab");
  expect(await focusedLabel(page)).toMatch(label);
};

test("RF-PN-18: con el teclado solo: agregar el siguiente, ponerle nombre, deshacer y guardar", async ({
  page,
}) => {
  await create(page, "Con el teclado");
  await tabTo(page, /^Evento de inicio($|;)/);
  await page.keyboard.press("t");
  await expect(element(page, /^Tarea/)).toHaveCount(1);
  await page.keyboard.press("Enter");
  await page.keyboard.type("Atender");
  await page.keyboard.press("Enter");
  await expect(element(page, /^Tarea «Atender»/)).toBeVisible();
  await page.keyboard.press("f");
  await expect(element(page, /^Evento de fin/)).toHaveCount(1);
  await page.keyboard.press("Control+z");
  await expect(element(page, /^Evento de fin/)).toHaveCount(0);
  await tabTo(page, /^Guardar$/);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Listo: se guardó el diagrama.")).toBeVisible();
});
