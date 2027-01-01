// CU-17 RF-EM-05, RF-EM-06, RF-GE-02, RF-GE-13, RF-GE-14, on the real server: what one person does with their own words under a report:
// its captures, a comment corrected and deleted, what is half written, and an answer that got lost.
import { expect, test } from "@playwright/test";
import { reportSteps } from "./reportSteps";
import { signedIn } from "./signedIn";

const { send, row, side, write, named } = reportSteps;

test("RF-EM-06: se suma una captura y se quita", async ({ page }) => {
  const message = named("Una idea con dibujo");
  await signedIn(page, "/feedback");
  await send(page, "idea", message);
  await row(page, message).click();
  const edit = (): Promise<void> => side(page).getByRole("button", { name: "Editar", exact: true }).click();
  const window = page.getByRole("dialog", { name: "Editar el reporte" });
  const save = async (): Promise<void> => {
    await window.getByRole("button", { name: "Guardar" }).click();
    await expect(window).toHaveCount(0);
  };
  await edit();
  const chooser = page.waitForEvent("filechooser");
  await window.getByRole("button", { name: "Sumar" }).click();
  const buffer = await page.screenshot();
  await (await chooser).setFiles({ name: "captura.png", mimeType: "image/png", buffer });
  await expect(window.locator("figure img")).toHaveCount(1);
  await save();
  const capture = side(page).locator("figure img");
  await expect(capture).toHaveAttribute("src", /^\/api\/files\/[0-9a-f]{64}\.webp$/);
  await expect(side(page).getByRole("button", { name: "Ver el original" })).toHaveCount(0);
  await edit();
  await window.getByRole("button", { name: "Quitar la captura" }).click();
  await save();
  await expect(side(page).getByText("Sin capturas")).toBeVisible();
});

test("RF-EM-05, RF-GE-13, RF-GE-14: lo propio se corrige y se borra con pregunta, y lo escrito no se pierde sin avisar", async ({
  page,
}) => {
  const message = named("Un reporte para charlar");
  const another = named("Otro reporte, sin nada");
  await signedIn(page, "/feedback");
  await send(page, "idea", another);
  await send(page, "idea", message);
  await row(page, message).click();
  await side(page).getByRole("button", { name: "Comentar", exact: true }).click();
  await expect(side(page).getByText("Falta el comentario")).toBeVisible();
  await write(side(page), "Lo beo mañana");

  await side(page).getByRole("button", { name: "Editar el comentario" }).click();
  const window = page.getByRole("dialog", { name: "Editar el comentario" });
  await window.getByLabel("Comentario", { exact: true }).fill("Lo veo mañana");
  // RF-TE-09: the first takes the cursor out of the box.
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  const question = page.getByRole("dialog", { name: "¿Descartar los cambios?" });
  await question.getByRole("button", { name: "Volver" }).click();
  await window.getByRole("button", { name: "Guardar" }).click();
  await expect(side(page).getByText("Lo veo mañana")).toBeVisible();
  await expect(side(page).getByText("Hoy, 12:00 · editado")).toBeVisible();

  // What is being written stays with its report, and leaving asks.
  await side(page).getByLabel("Escribí un comentario").fill("A medio escribir");
  await row(page, "Otro reporte").click();
  await expect(side(page).getByLabel("Escribí un comentario")).toHaveValue("");
  await row(page, message).click();
  await expect(side(page).getByLabel("Escribí un comentario")).toHaveValue("A medio escribir");
  await page.getByRole("button", { name: "Configuración" }).click();
  await question.getByRole("button", { name: "Volver" }).click();
  await expect(side(page).getByLabel("Escribí un comentario")).toHaveValue("A medio escribir");

  await side(page).getByRole("button", { name: "Borrar el comentario" }).click();
  const ask = page.getByRole("dialog", { name: "¿Borrar el comentario?" });
  await ask.getByRole("button", { name: "Volver" }).click();
  await expect(side(page).getByText("Lo veo mañana")).toBeVisible();
  await side(page).getByRole("button", { name: "Borrar el comentario" }).click();
  await ask.getByRole("button", { name: "Borrar" }).click();
  await expect(side(page).getByText("Lo veo mañana")).toHaveCount(0);
});

test("RF-GE-02, ADR-0028 §6: un comentario que llegó sin respuesta no se escribe dos veces con «Reintentar»", async ({
  page,
}) => {
  const message = named("Un reporte sin respuesta");
  await signedIn(page, "/feedback");
  await send(page, "idea", message);
  await row(page, message).click();
  const comment = "**/api/feedback/comment";
  await page.route(comment, async (route) => {
    await route.fetch();
    await route.abort();
  });
  await side(page).getByLabel("Escribí un comentario").fill("Una sola vez");
  await side(page).getByRole("button", { name: "Comentar", exact: true }).click();
  const notice = page
    .getByRole("alert")
    .filter({ hasText: "Guardar el comentario. No sabemos si se guardó." });
  await expect(notice).toBeVisible();
  await expect(side(page).getByLabel("Escribí un comentario")).toHaveValue("Una sola vez");
  await page.unroute(comment);
  await notice.getByRole("button", { name: "Reintentar" }).click();
  await expect(side(page).getByLabel("Escribí un comentario")).toHaveValue("");
  await expect(side(page).getByRole("listitem")).toHaveCount(1);
});
