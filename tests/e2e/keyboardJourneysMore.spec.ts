// CU-24, part A: the other sections used with the keyboard alone, from the menu.
import { expect, test } from "@playwright/test";
import { apiVersion } from "../../src/shared/api-version";
import { arrowTo, button, goTo, marked, markRow, openMore, press, pressButton, write } from "./keyboardSteps";
import { signedIn } from "./signedIn";

test("Ventas del día y caja: a sale opens, and the mark is on it when it closes", async ({ page }) => {
  await goTo(page, { letter: "j", path: "/sales" });
  await markRow(page, "Cable unipolar");
  await press(page, "Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await press(page, "Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(marked(page)).toContainText("Cable unipolar");
});

test("Clientes and Cliente: found by name, opened, and charged from its page", async ({ page }) => {
  await goTo(page, { letter: "c", path: "/customers" });
  const finder = page.getByPlaceholder("Buscá un cliente por nombre");
  await expect(finder).toBeFocused();
  await write(page, "ruiz");
  await markRow(page, /Ruiz/);
  await press(page, "Enter");
  await expect(page).toHaveURL(/\/customer\/./);
  await pressButton(page, "Editar los datos");
  await expect(page.getByRole("dialog").locator("input").first()).toBeFocused();
  // The first one takes the cursor out of its box.
  await press(page, "Escape", "Escape");
  await expect(button(page, "Editar los datos")).toHaveAttribute("data-marked", "");
});

test("Costos fijos: a new one's window, with the cursor in its first box", async ({ page }) => {
  await goTo(page, { letter: "f", path: "/expenses" });
  await pressButton(page, "Anotar un costo fijo");
  await expect(page.getByRole("dialog").locator("input:focus")).toHaveCount(1);
  await press(page, "Escape", "Escape");
  await expect(button(page, "Anotar un costo fijo")).toHaveAttribute("data-marked", "");
});

test("Reportes: where a number comes from", async ({ page }) => {
  await goTo(page, { letter: "r", path: "/reports" });
  await pressButton(page, /^Ventas(\s*\$|$)/);
  await expect(page.getByRole("dialog", { name: "Ventas" })).toBeVisible();
  await press(page, "Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Anomalías: one opens beside the list", async ({ page }) => {
  await goTo(page, { letter: "d", path: "/anomalies" });
  const second = page.locator("section [data-mark]").nth(1);
  const name = (await second.innerText()).split("\n")[0] ?? "";
  await markRow(page, name);
  await press(page, "Enter");
  await expect(page.getByRole("complementary").getByText(name).first()).toBeVisible();
});

test("Administración: a person's roles", async ({ page }) => {
  await goTo(page, { letter: "d", path: "/users", tabs: 3 });
  await markRow(page, "usuario2@ejemplo.com");
  await openMore(page);
  await press(page, "Enter");
  await expect(page.getByRole("dialog").getByText("usuario2@ejemplo.com").first()).toBeVisible();
  await press(page, "Escape");
  await expect(marked(page)).toContainText("usuario2@ejemplo.com");
});

test("Roles: one opens beside the list", async ({ page }) => {
  await goTo(page, { letter: "d", path: "/roles", tabs: 4 });
  await markRow(page, "Mostrador");
  await press(page, "Enter");
  await expect(page.getByRole("textbox", { name: "Nombre" })).toHaveValue("Mostrador");
});

test("Procesos: a diagram opens; the cursor goes into its drawing with Enter and out with Esc", async ({
  page,
}) => {
  await goTo(page, { letter: "p", path: "/processes" });
  await markRow(page, "Recepción de mercadería");
  await press(page, "Enter");
  const drawing = page.getByRole("group", { name: "Dibujo del diagrama" });
  await arrowTo(page, page.locator("[data-own-keys]"));
  await press(page, "Enter");
  await expect(page.locator("[data-own-keys] :focus")).toHaveCount(1);
  await press(page, "Escape");
  await expect(drawing).not.toBeFocused();
});

test("Horario del local and Claves de servicios, tabs of Administración, Sugerencias and Configuración: opened from the menu", async ({
  page,
}) => {
  await goTo(page, { letter: "d", path: "/shop-hours", tabs: 2 });
  await goTo(page, { letter: "d", path: "/secrets", tabs: 6 });
  await goTo(page, { letter: "s", path: "/feedback" });
  await goTo(page, { letter: "g", path: "/settings" });
  await pressButton(page, /Atajos de teclado/);
  await expect(page).toHaveURL(/\/shortcuts$/);
});

// RF-TE-17. An action the server refuses is recorded too: enough of them for more than one page of Actividad.
test("Actividad: «Ver más antiguas» takes the mark to the first of the older ones", async ({ page }) => {
  await signedIn(page, "/sell");
  const { baseURL } = test.info().project.use;
  for (let at = 0; at < 51; at += 1)
    await page.request.post("/api/roles/save", {
      data: { id: null, version: 0, name: "Mostrador", description: "", permissions: ["sales.view"] },
      headers: {
        "Idempotency-Key": crypto.randomUUID(),
        "X-Api-Version": String(apiVersion),
        Origin: String(baseURL),
      },
    });
  await goTo(page, { letter: "d", path: "/audit", tabs: 5 });
  const rows = page.locator("section [data-mark]");
  await button(page, "Ver más antiguas").waitFor();
  const before = await rows.count();
  await pressButton(page, "Ver más antiguas");
  // Until they come, the mark is still on the button.
  const markedAt = (): Promise<number> =>
    rows.evaluateAll((all) => all.findIndex((one) => one.hasAttribute("data-marked")));
  await expect.poll(markedAt).toBe(before);
  await press(page, "Enter");
  await expect(marked(page)).toHaveCount(1);
});
