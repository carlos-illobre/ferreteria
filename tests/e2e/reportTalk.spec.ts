// CU-17 RF-EM-05 to RF-EM-08, on the real server and with two people: who sends a report from the phone and never reviews them, and
// who reviews them on the computer. They write under it, edit it, find what is new, and lose nothing in silence.
import { expect, test } from "@playwright/test";
import { reportSteps } from "./reportSteps";
import { signedIn } from "./signedIn";

const { sellerWith, row, side, write, named } = reportSteps;

test("RF-EM-05, RF-EM-07, RF-EM-08: quien mandó el reporte ve solo los suyos, y se contestan con quien los revisa", async ({
  page,
  browser,
}) => {
  const message = named("El ticket sale cortado");
  const phone = await sellerWith(browser, message);
  await expect(row(phone, message)).toBeVisible();
  await expect(phone.getByText("La planilla nueva se importó")).toHaveCount(0);

  await signedIn(page, "/feedback");
  await expect(row(page, message).getByText("Nuevo")).toHaveCount(0);
  await row(page, message).click();
  await write(side(page), "¿Con qué impresora?\n<b>La del mostrador</b>");
  await expect(side(page).getByText("<b>La del mostrador</b>")).toBeVisible();

  await phone.reload();
  await expect(row(phone, message).getByText("Nuevo")).toBeVisible();
  await expect(row(phone, message).getByLabel("1 comentario")).toBeVisible();
  await row(phone, message).click();
  const report = phone.getByRole("dialog", { name: "Error" });
  await expect(report.getByText("¿Con qué impresora?")).toBeVisible();
  await expect(report.getByRole("button", { name: /^(Marcar hecho|Descartar)$/ })).toHaveCount(0);
  await expect(report.getByRole("button", { name: "Borrar el comentario" })).toHaveCount(0);
  await write(report, "Con la chica");
  await report.getByRole("button", { name: "Sugerencias" }).click();
  await expect(row(phone, message).getByText("Nuevo")).toHaveCount(0);
  await expect(row(phone, message).getByLabel("2 comentarios")).toBeVisible();

  await page.reload();
  await expect(row(page, message).getByText("Nuevo")).toBeVisible();
  await row(page, message).click();
  await expect(side(page).getByText("Con la chica")).toBeVisible();
  await expect(row(page, message).getByText("Nuevo")).toHaveCount(0);
  await phone.context().close();
});

test("RF-EM-06: editado por quien lo revisa, dice por quién y muestra el original; dos a la vez, el segundo se entera", async ({
  page,
  browser,
}) => {
  const message = named("No se ve el total");
  const phone = await sellerWith(browser, message);
  await signedIn(page, "/feedback");
  await row(page, message).click();
  await row(phone, message).click();
  await phone.getByRole("button", { name: "Editar", exact: true }).click();
  const late = phone.getByRole("dialog", { name: "Editar el reporte" });
  await late.getByLabel("Qué pasó").fill(`${message}, del celular`);

  await side(page).getByRole("button", { name: "Editar", exact: true }).click();
  const first = page.getByRole("dialog", { name: "Editar el reporte" });
  await first.getByLabel("Qué pasó").fill(`${message}, de la compu`);
  await first.getByRole("button", { name: "Guardar" }).click();
  await expect(first).toHaveCount(0);
  await expect(side(page).getByText(/^Editado por .+ · Hoy, 12:00/)).toBeVisible();
  await side(page).getByRole("button", { name: "Ver el original" }).click();
  await expect(side(page).getByRole("blockquote").getByText(message, { exact: true })).toBeVisible();

  await late.getByRole("button", { name: "Guardar" }).click();
  await expect(late.getByText(/editó este reporte mientras lo cambiabas/)).toBeVisible();
  await expect(late.getByText(`${message}, de la compu`)).toBeVisible();
  await expect(late.getByLabel("Qué pasó")).toHaveValue(`${message}, del celular`);
  await late.getByRole("button", { name: "Guardar" }).click();
  await expect(late).toHaveCount(0);
  await expect(phone.getByText(`${message}, del celular`, { exact: true }).last()).toBeVisible();
  await phone.context().close();
});
