// P-21 Actividad (/audit, CU-21, RF-AU-19): the approved look of the screen, its filters, the detail of an entry and
// «Revisar el registro». The mock backend takes the state from ?audit=<scenario>: «empty» has no activity yet,
// «changed» answers that the record does not match.
import { expect, test, type Page } from "@playwright/test";
import { isPhone } from "./isPhone";
import { open, type Mode } from "./open";
import { shot } from "./shot";

const openAudit = (page: Page, query = "", mode: Mode = "light"): Promise<void> =>
  open(page, `/audit${query}`, { mode, ready: "Cobró la venta 0187" });

// The computer shows the entry beside the list; the phone opens it in its own page.
const openEntry = async (page: Page, title: string): Promise<void> => {
  await page.getByText(title, { exact: true }).first().click();
  await page.getByText("Por qué", { exact: true }).waitFor();
};

// A page asked again has arrived: the list is no longer busy (it fades while it waits).
const settled = (page: Page): Promise<void> => expect(page.locator('[aria-busy="true"]')).toHaveCount(0);

// The older entries (past the first page) come with «Ver más antiguas».
const more = async (page: Page, title: string): Promise<void> => {
  const row = page.getByText(title, { exact: true }).first();
  if (await row.count()) return;
  await page.getByRole("button", { name: "Ver más antiguas" }).click();
  await row.waitFor();
  await settled(page);
};

for (const mode of ["light", "dark"] as const) {
  test(`default, ${mode}`, async ({ page }) => {
    await openAudit(page, "", mode);
    await shot(page, "audit-default");
  });
}

// RF-AU-19: each kind of entry, as the detail says it: not done and why; a field that is not shown; what the system
// changed; a renamed role «(hoy: …)»; a deleted customer; the device's time; who confirmed.
const entries = [
  ["Cobró una venta", "audit-refused"],
  ["Cambió los datos de un cliente", "audit-hidden"],
  ["Importó la lista de un proveedor: 3.000 precios cambiados y 12 productos nuevos", "audit-summary"],
  ["Guardó el rol Cajero", "audit-renamed"],
  ["Borró un cliente recién agregado", "audit-deleted"],
  ["Cobró un pago de la cuenta corriente de un cliente", "audit-device-time"],
  ["Le sacó el acceso a usuario4@ejemplo.com", "audit-confirmed"],
] as const;

for (const [title, name] of entries) {
  test(`entry ${name}`, async ({ page }) => {
    await openAudit(page);
    await more(page, title);
    await openEntry(page, title);
    await shot(page, name);
  });
}

test("entry in dark", async ({ page }) => {
  await openAudit(page, "", "dark");
  await openEntry(page, "Dio de baja unidades de Silicona acética Fixnova A300");
  await shot(page, "audit-written-off");
});

// The phone's filters, in a sheet; the computer's, a list to search.
test("filters", async ({ page }) => {
  await openAudit(page);
  if (isPhone()) await page.getByRole("button", { name: "Filtros" }).click();
  await page.getByRole("button", { name: "Hecho por" }).click();
  await page.getByText("Todas las personas", { exact: true }).waitFor();
  await shot(page, "audit-filter-person");
});

test("filtered between two days", async ({ page }) => {
  await openAudit(page);
  if (isPhone()) await page.getByRole("button", { name: "Filtros" }).click();
  await page.getByRole("button", { name: "Hecho por" }).click();
  await page.getByRole("option", { name: /Usuario 3/ }).click();
  await page.getByRole("button", { name: "Fechas" }).click();
  await page.getByText("Entre dos fechas", { exact: true }).click();
  await page.getByText("Hecho por: Usuario 3").first().waitFor();
  // The list asked again: Usuario 2's sale is gone.
  await page.getByRole("button", { name: /^Cobró la venta 0187/ }).waitFor({ state: "detached" });
  await page.getByRole("heading", { name: "Cobró la venta 0187" }).waitFor({ state: "detached" });
  await settled(page);
  await shot(page, "audit-filtered");
});

test("nothing with these filters", async ({ page }) => {
  await openAudit(page);
  if (isPhone()) await page.getByRole("button", { name: "Filtros" }).click();
  await page.getByRole("button", { name: "Grupo" }).click();
  await page.getByRole("option", { name: "Costos fijos" }).click();
  if (isPhone()) await page.getByRole("button", { name: "Ver la actividad" }).click();
  await page.getByRole("radio", { name: "No se hizo" }).click();
  await page.getByText("No hay actividad con esos filtros.").waitFor();
  await settled(page);
  await shot(page, "audit-none");
});

test("no activity yet", async ({ page }) => {
  await open(page, "/audit?audit=empty", { ready: "Todavía no hay actividad" });
  await shot(page, "audit-empty");
});

// RF-AU-13: «Revisar el registro» and its answers; S4 UI-18: the last entries missing; S4 UI-9: the check that does
// not come back, over the list.
for (const [query, name] of [
  ["", "audit-check-whole"],
  ["?audit=changed", "audit-check-changed"],
  ["?audit=missing", "audit-check-missing"],
  ["?audit=checkFails", "audit-check-failed"],
] as const) {
  test(`check ${name}`, async ({ page }) => {
    await openAudit(page, query);
    await page.getByRole("button", { name: "Revisar el registro" }).click();
    await page.getByText(/no coincide\.|está completo:|faltan las últimas|No se pudo revisar/).waitFor();
    await shot(page, name);
  });
}

// S4 UI-2 UI-3 UI-4: a category whose name is one word of 60 letters and a role whose name would turn its phrase stay
// inside the list, the time and «No se hizo» in sight; an action not done says so opened, with or without its reason.
for (const mode of ["light", "dark"] as const) {
  test(`long names, ${mode}`, async ({ page }) => {
    await openAudit(page, "?audit=long", mode);
    await shot(page, "audit-long");
  });
}

for (const [title, name] of [
  ["Le sacó el acceso a una persona", "audit-refused-reason"],
  ["Guardó el rol", "audit-refused-unknown"],
] as const) {
  test(`not done: ${name}`, async ({ page }) => {
    await openAudit(page, "?audit=long");
    await openEntry(page, title);
    await shot(page, name);
  });
}

// S4 UI-12: a person given a role, with their email in small under the name, so two of the same name read apart.
test("person with their email", async ({ page }) => {
  await openAudit(page, "?audit=long");
  await openEntry(page, "Le dio el rol Mostrador a Usuario 2");
  await shot(page, "audit-person-email");
});
