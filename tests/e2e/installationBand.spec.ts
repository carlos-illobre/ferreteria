// RF-CF-21 RF-CF-23 (S7 UI-1, UI-2, UI-4, UI-6, UI-7): the band of preproduction against the real backend: never a
// working screen without knowing the installation, the band in sight over every layer, the tab's own title, and
// nothing of Drive where there are no copies.
import { expect, test, type Page } from "@playwright/test";
import { e2ePhoneToken, e2ePreproductionPort } from "./e2eSession";
import { signedIn } from "./signedIn";

const BAND = "Preproducción:";
const INSTALLATION = "**/api/login/installation";

test.use({ baseURL: `http://localhost:${e2ePreproductionPort}` });

// No fixed layer (a page, a panel, a gate and its veil) lies over the band's own words. elementFromPoint would not
// do: the frame behind a layer takes no pointer, so the page's body answers there.
const isBandOnTop = (page: Page): Promise<boolean> =>
  page
    .getByRole("status")
    .getByText(BAND)
    .evaluate((band) => {
      // The whole line of the band, as far as its words reach.
      const line = document.createRange();
      line.selectNodeContents(band.parentElement ?? band);
      const words = line.getBoundingClientRect();
      const covers = (layer: Element): boolean => {
        const box = layer.getBoundingClientRect();
        return (
          box.top < words.bottom && box.bottom > words.top && box.left < words.right && box.right > words.left
        );
      };
      const isLayer = (element: Element): boolean =>
        getComputedStyle(element).position === "fixed" && !element.contains(band) && !band.contains(element);
      return ![...document.querySelectorAll("body *")].some((element) => isLayer(element) && covers(element));
    });

// The first answer about the installation fails; later ones go through.
const failFirstAnswer = async (page: Page): Promise<void> => {
  let isFirst = true;
  await page.route(INSTALLATION, async (route) => {
    if (!isFirst) return route.continue();
    isFirst = false;
    return route.fulfill({ status: 500, body: "{}" });
  });
};

test.describe("sin saber el ambiente", () => {
  test("S7 UI-1 RF-CF-21: un dispositivo que nunca lo supo no deja trabajar y reintenta al volver la conexión", async ({
    page,
  }) => {
    await failFirstAnswer(page);
    await signedIn(page, "/expenses");
    await expect(page.getByText("No se pudo cargar")).toBeVisible();
    await expect(page.getByRole("button", { name: /Pasar a/ })).toHaveCount(0);
    await page.evaluate(() => dispatchEvent(new Event("online")));
    await expect(page.getByText(BAND)).toBeVisible();
    await expect(page.getByText("No se pudo cargar")).toHaveCount(0);
  });

  test("S7 UI-1: también reintenta con «Reintentar»", async ({ page }) => {
    await failFirstAnswer(page);
    await signedIn(page, "/sell");
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByText(BAND)).toBeVisible();
  });

  test("S7 UI-1: un dispositivo que ya lo supo abre con su franja aunque el servidor no conteste", async ({
    page,
  }) => {
    await signedIn(page, "/sell");
    await expect(page.getByText(BAND)).toBeVisible();
    await page.route(INSTALLATION, (route) => route.fulfill({ status: 500, body: "{}" }));
    await page.reload();
    await expect(page.getByText(BAND)).toBeVisible();
    await expect(page.getByText("No se pudo cargar")).toHaveCount(0);
  });
});

test.describe("sin sesión", () => {
  for (const [screen, path] of [
    ["el ingreso", "/"],
    ["Privacidad", "/privacidad"],
  ] as const)
    test(`S7 UI-5 RF-CF-21: ${screen} muestra la franja`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole("status").getByText(BAND)).toBeVisible();
    });

  test("S7 UI-1 UI-5: un dispositivo que nunca lo supo no muestra el ingreso como el del negocio", async ({
    page,
  }) => {
    await failFirstAnswer(page);
    await page.goto("/");
    await expect(page.getByText("No se pudo cargar")).toBeVisible();
    await expect(page.getByRole("button", { name: /Google/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Reintentar" }).click();
    await expect(page.getByRole("status").getByText(BAND)).toBeVisible();
  });
});

test("S7 UI-4: la pestaña dice «Preproducción» y se instala con su propio nombre", async ({ page }) => {
  await signedIn(page, "/sell");
  await expect(page).toHaveTitle("Preproducción · Ferrebress · v0.dev");
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest-preproduccion.webmanifest",
  );
  const manifest = await (await page.request.get("/manifest-preproduccion.webmanifest")).json();
  expect(manifest.name).toBe("Ferrebress Preproducción");
});

test("S7 UI-2: en la compu, el panel de «Copias de seguridad» no tapa la franja", async ({ page }) => {
  await signedIn(page, "/admin");
  await page.getByRole("button", { name: "Ver todo" }).click();
  await expect(page.getByRole("dialog", { name: "Copias de seguridad" })).toBeVisible();
  expect(await isBandOnTop(page)).toBe(true);
});

test("S7 UI-7 RF-CF-23: una vuelta de Google armada a mano no dice que Drive quedó conectado", async ({
  page,
}) => {
  await signedIn(page, "/admin?drive=connected");
  await expect(page.getByText("Este ambiente no hace copias: sus datos se descartan.")).toBeVisible();
  await expect(page.getByText(/Google Drive conectado/)).toHaveCount(0);
});

test.describe("en el celular", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("S7 UI-2 RF-CF-21: la ficha de un producto deja la franja a la vista", async ({ page }) => {
    await signedIn(page, "/catalog", e2ePhoneToken);
    await page
      .getByText(/serie 700 cr-v/i)
      .first()
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(await isBandOnTop(page)).toBe(true);
  });

  // On the phone: the computer's gate would take one of the codes a network may hold at once.
  test("S7 UI-6: «Se cerró la sesión» nombra la preproducción y deja la franja a la vista", async ({
    page,
  }) => {
    await signedIn(page, "/settings", e2ePhoneToken);
    await page.getByText("Cómo se ve").waitFor();
    await page.context().clearCookies();
    await page.getByRole("radio", { name: /Bosque/ }).click();
    const gate = page.getByRole("dialog", { name: "Se cerró la sesión" });
    await expect(gate.getByText(/Es la preproducción: una copia para probar\./)).toBeVisible();
    expect(await isBandOnTop(page)).toBe(true);
  });

  test("S7 UI-2: «Ver todo» de las copias deja la franja a la vista", async ({ page }) => {
    await signedIn(page, "/admin", e2ePhoneToken);
    await page.getByRole("button", { name: "Ver todo" }).click();
    await expect(page.getByRole("dialog", { name: "Copias de seguridad" })).toBeInViewport();
    expect(await isBandOnTop(page)).toBe(true);
  });
});
