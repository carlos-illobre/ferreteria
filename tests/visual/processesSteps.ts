// Visual tests of Procesos (CU-22): the steps that reach each state, on the computer and the phone.
import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";

export const fixture = (path: string): string =>
  fileURLToPath(new URL(`../../src/modules/bpmn/fixtures/${path}`, import.meta.url));

// The drawing is in once its shapes are.
export const drawn = (page: Page): Promise<void> => page.locator(".bpmnShape").first().waitFor();

// A diagram open: beside the list on the computer, in its page on the phone.
export const openDiagram = async (page: Page, name: string): Promise<void> => {
  await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();
  if (isPhone()) await expect(page.getByRole("dialog", { name })).toBeInViewport({ ratio: 1 });
  await drawn(page);
};

export const edit = async (page: Page, name: string): Promise<void> => {
  await openDiagram(page, name);
  await page.getByRole("button", { name: "Editar" }).click();
  await drawn(page);
};

// One change on screen: a lane more («Agregar carril»: on the rail, or in the phone's «Agregar»).
export const change = async (page: Page): Promise<void> => {
  if (isPhone()) await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await page.getByRole("button", { name: /^Agregar carril/ }).click();
  await expect(page.getByText("Sin guardar")).toBeVisible();
};

export const save = (page: Page): Promise<void> =>
  page.getByRole("button", { name: "Guardar", exact: true }).click();

type Upload = string | { name: string; mimeType: string; buffer: Buffer };

// The phone brings a file from «Archivo»; the computer, from beside the title.
export const bring = async (page: Page, file: Upload): Promise<void> => {
  if (isPhone()) await page.getByRole("button", { name: "Archivo" }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole(isPhone() ? "menuitem" : "button", { name: /Traer de un archivo/ }).click();
  await (await chooser).setFiles(file);
};

const ns =
  'xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" ' +
  'xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"';

// RF-PN-13: a drawing past the elements allowed (securityLimits.diagramElements).
export const tooMany = (): Upload => {
  const ids = Array.from({ length: 1001 }, (_, index) => `Task_${index}`);
  const tasks = ids.map((id) => `<bpmn:task id="${id}" name="Paso"/>`).join("");
  const at = (index: number): string => `x="${(index % 40) * 120}" y="${Math.floor(index / 40) * 100}"`;
  const shapes = ids
    .map(
      (id, index) =>
        `<bpmndi:BPMNShape id="${id}_di" bpmnElement="${id}"><dc:Bounds ${at(index)} width="100" height="80"/></bpmndi:BPMNShape>`,
    )
    .join("");
  const plane = `<bpmndi:BPMNDiagram id="BD"><bpmndi:BPMNPlane id="BP" bpmnElement="P">${shapes}</bpmndi:BPMNPlane></bpmndi:BPMNDiagram>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><bpmn:definitions ${ns} id="D" targetNamespace="x"><bpmn:process id="P">${tasks}</bpmn:process>${plane}</bpmn:definitions>`;
  return { name: "grande.bpmn", mimeType: "application/xml", buffer: Buffer.from(xml) };
};
