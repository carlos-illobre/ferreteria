// CU-22 RF-PN-10 RF-PN-11 (ADR-0051 §9): bringing in each good file of the BPMN module's fixtures, one exported by
// another program and one refused; and what is downloaded comes back the same.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";
import { create } from "./processesSteps";

const fixtures = fileURLToPath(new URL("../../src/modules/bpmn/fixtures/", import.meta.url));
const goodFiles = readdirSync(join(fixtures, "good"));

const bring = async (
  page: Page,
  file: string | { name: string; mimeType: string; buffer: Buffer },
): Promise<void> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Traer de un archivo" }).click();
  await (await chooser).setFiles(file);
};

const downloaded = async (page: Page): Promise<string> => {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Bajar" }).click();
  await page.getByRole("menuitem", { name: /^Archivo BPMN/ }).click();
  return readFileSync(await (await download).path(), "utf8");
};

test("RF-PN-11: trae cada archivo bueno, también el de otro programa, y rechaza uno que no se dibuja", async ({
  page,
}) => {
  await create(page, "Archivos traídos");
  for (const file of goodFiles) {
    await bring(page, join(fixtures, "good", file));
    await expect(page.getByText(/^Se trajo el diagrama del archivo\./).last()).toBeVisible();
  }
  await bring(page, join(fixtures, "good", "camunda-export.bpmn"));
  await expect(
    page.getByText(/Se quitaron datos de otro programa que acá no se usan\./).last(),
  ).toBeVisible();
  await bring(page, join(fixtures, "bad", "timer-and-subprocess.bpmn"));
  await expect(page.getByText(/^El archivo tiene elementos que este editor no dibuja: /)).toBeVisible();
});

test("RF-PN-10 RF-PN-11: lo que se baja se vuelve a traer igual", async ({ page }) => {
  await signedIn(page, "/processes");
  await page.getByRole("button", { name: /^Recepción de mercadería/ }).click();
  await page.locator(".bpmnShape").first().waitFor();
  const first = await downloaded(page);
  await page.getByRole("button", { name: "Editar" }).click();
  await bring(page, {
    name: "Recepción de mercadería.bpmn",
    mimeType: "application/xml",
    buffer: Buffer.from(first),
  });
  await expect(page.getByText("Se trajo el diagrama del archivo.").last()).toBeVisible();
  expect(await downloaded(page)).toBe(first);
});
