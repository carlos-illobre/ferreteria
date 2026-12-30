// End-to-end tests of Procesos (CU-22): the steps the walks share, on the real server.
import { expect, type Page } from "@playwright/test";
import { signedIn } from "./signedIn";

// An element of the drawing, by what a screen reader hears of it.
export const element = (page: Page, name: RegExp | string): ReturnType<Page["getByRole"]> =>
  page.getByRole("group", { name: "Dibujo del diagrama" }).getByRole("button", { name });

// A new diagram, open in the editor with its start event.
export const create = async (page: Page, name: string): Promise<void> => {
  await signedIn(page, "/processes");
  await page.getByRole("button", { name: "Nuevo diagrama" }).click();
  await page.getByRole("textbox", { name: "Nombre" }).fill(name);
  await page.getByRole("button", { name: "Crear el diagrama" }).click();
  // Only the editor has «Listo»: until it opens, the start event in sight may be the one of the diagram open before.
  await expect(page.getByRole("button", { name: "Listo", exact: true })).toBeVisible();
  await expect(element(page, /^Evento de inicio/)).toBeVisible();
};
