// CU-02 RF-CF-02 RF-CF-04: the search of Parámetros and its folded sections, on the real backend, on the computer and on the phone.
import { expect, test, type Page } from "@playwright/test";
import { pressSection, sectionOf } from "./paramSections";
import { signedIn } from "./signedIn";

const placeholder = "Buscá un parámetro: recargo, redondeo…";
const sections = (page: Page): ReturnType<Page["locator"]> => page.locator("[data-params] summary");
const late = "Pedido atrasado después de";

// As if this account could only do this.
const only = async (page: Page, permissions: string[]): Promise<void> => {
  await page.route("**/api/login/account", async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, json: { ...((await response.json()) as object), permissions } });
  });
};

test("CU-02: abre con todo plegado y los valores a la vista; buscar deja solo lo que coincide, y Enter entra en su caja", async ({
  page,
}) => {
  await signedIn(page, "/admin");
  const search = page.getByPlaceholder(placeholder);
  await expect(search).toBeFocused();
  await expect(sections(page)).toHaveCount(9);
  await expect(page.locator("[data-params] details[open]")).toHaveCount(0);
  await expect(sectionOf(page, "Precios")).toContainText("Redondeo $ 1.000");
  await expect(sectionOf(page, "Datos públicos")).toBeInViewport({ ratio: 1 });

  await page.keyboard.type("INTERÉS");
  await expect(sections(page)).toHaveCount(1);
  await expect(page.getByLabel("Crédito", { exact: true })).toBeVisible();
  await expect(page.getByText("Paso de venta de cada unidad")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Efectivo", { exact: true })).toBeFocused();

  await search.fill("zapato");
  await expect(page.getByText("Ningún parámetro con «zapato»")).toBeVisible();
  await page.getByRole("button", { name: "Ver todos" }).click();
  await expect(sections(page)).toHaveCount(9);
  await search.fill("recargo");
  await page.getByRole("button", { name: "Borrar la búsqueda" }).click();
  await expect(search).toBeFocused();
  await expect(page.locator("[data-params] details[open]")).toHaveCount(0);
});

test("RF-CF-02 RF-GE-14: plegada, una sección dice lo que falta guardar y lo inválido; «Guardar cambios» la abre", async ({
  page,
}) => {
  await signedIn(page, "/admin");
  await pressSection(page, "Precios");
  await page.getByLabel("Múltiplo de redondeo", { exact: true }).fill("500");
  await pressSection(page, "Precios");
  await expect(sectionOf(page, "Precios")).toContainText("1 sin guardar");
  await expect(sectionOf(page, "Precios")).toContainText("Redondeo $ 500");
  await pressSection(page, "Compras");
  await page.getByLabel(late, { exact: true }).fill("-4");
  await pressSection(page, "Compras");
  await expect(sectionOf(page, "Compras")).toContainText("1 para revisar");
  // Also with its section out of what the search leaves.
  await page.getByPlaceholder(placeholder).fill("recargo");
  await expect(sectionOf(page, "Compras")).toHaveCount(0);
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByLabel(late, { exact: true })).toBeFocused();
  await expect(page.getByLabel(late, { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByText(`Revisá «${late}» (Compras).`)).toBeVisible();
});

test("CU-15: «Actualizar las categorías», en Costos fijos, llega con su sección abierta", async ({
  page,
}) => {
  await signedIn(page, "/expenses");
  await page.getByRole("button", { name: "Actualizar las categorías" }).click();
  await expect(page).toHaveURL(/\/admin\?section=exp$/);
  await expect(page.getByLabel("Nueva categoría")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-params] details[open]")).toHaveCount(1);
});

test("CU-02: lo que está en otra parte de Administración se ofrece y lleva ahí", async ({ page }) => {
  await signedIn(page, "/admin");
  await page.getByPlaceholder(placeholder).fill("copias");
  await page.getByRole("button", { name: /^Copias de seguridad/ }).click();
  await expect(page).toHaveURL(/\/backups$/);
});

test("RF-CF-04: el horario del local se encuentra como se lo llama, y plegado dice cuál es", async ({
  page,
}) => {
  await signedIn(page, "/admin");
  await expect(sectionOf(page, "Horario del local")).toContainText(/ de \d/);
  for (const word of ["horario", "abre", "cierra", "feriado"]) {
    await page.getByPlaceholder(placeholder).fill(word);
    await expect(sectionOf(page, "Horario del local")).toBeVisible();
  }
  await expect(page.getByRole("switch", { name: "Abre el domingo" })).toBeVisible();
});

test("RF-US-22: con «Parámetros del sistema» solo, ni las secciones del negocio ni lo que no puede abrir", async ({
  page,
}) => {
  await only(page, ["params.edit"]);
  await signedIn(page, "/admin");
  await expect(sections(page)).toHaveCount(2);
  await expect(sectionOf(page, "Procesos")).toBeVisible();
  await expect(sectionOf(page, "Datos públicos")).toBeVisible();
  for (const word of ["recargo", "horario", "actividad"]) {
    await page.getByPlaceholder(placeholder).fill(word);
    await expect(page.getByText(`Ningún parámetro con «${word}»`)).toBeVisible();
  }
});

for (const width of [360, 390])
  test.describe(`en un celular de ${width}`, () => {
    test.use({ viewport: { width, height: 844 } });

    test("CU-02: busca sin abrir el teclado sola, y una sección abierta se ve desde su título", async ({
      page,
    }) => {
      await signedIn(page, "/admin");
      const search = page.getByPlaceholder("Buscá: recargo, redondeo…");
      await expect(sections(page)).toHaveCount(9);
      await expect(search).not.toBeFocused();
      await pressSection(page, "Ventas");
      await expect(sectionOf(page, "Ventas")).toBeInViewport({ ratio: 1 });
      await expect(page.getByLabel("Efectivo", { exact: true })).toBeInViewport({ ratio: 1 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
      await search.fill("redondeo");
      await expect(sections(page)).toHaveCount(1);
      await expect(page.getByLabel("Múltiplo de redondeo", { exact: true })).toBeVisible();
    });
  });
