// RF-TE-38, CU-24: every screen of the application, each with the way to open it. A new one that is not here fails a test.
import { expect, type Page } from "@playwright/test";
import { e2ePayrollToken } from "./e2eSession";
import { watchReach } from "./keyboardReach";
import { signedIn } from "./signedIn";

const openFirst = (selector: string) => (page: Page) => page.locator(selector).first().click();

// CU-27: the seed keeps no files, so there is no sheet to see until one is uploaded.
const openSheet = async (page: Page): Promise<void> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  await (
    await chooser
  ).setFiles({ name: "sin-lector.csv", mimeType: "text/csv", buffer: Buffer.from("Uno,1\nDos,2") });
  await page.getByRole("button", { name: "sin-lector.csv", exact: true }).first().click();
};

// RF-LP-21: one nobody could read, by its button in «Sin terminar».
const openPath = async (page: Page): Promise<void> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  const buffer = Buffer.from(`Tres,${crypto.randomUUID()}\nCuatro,2`);
  await (await chooser).setFiles({ name: "sin-tabla.csv", mimeType: "text/csv", buffer });
  await page.getByRole("button", { name: "Ver por qué: sin-tabla.csv", exact: true }).first().click();
};

// Each screen by its route; the ones of one thing (a customer), from the list that opens them.
interface Way {
  from?: string;
  open?: (page: Page) => Promise<void>;
  token?: string;
  // RF-TE-44: its main box, with the cursor when it opens; the others have none, and the arrows start at once.
  main?: string;
}
export const screens: Record<string, Way> = {
  "/sell": { main: "Buscá un producto para sumarlo" },
  "/lists": {},
  "/lists/path/:id": { from: "/lists", open: openPath },
  "/lists/sheet/:id": { from: "/lists", open: openSheet, main: "Buscá en la planilla" },
  "/catalog": { main: "Buscá por nombre, marca o código" },
  "/price-history": { main: "Buscá un producto" },
  "/product/:id": { from: "/price-history", open: openFirst("tbody [data-mark-main]") },
  "/count": { main: "Buscá un producto para contarlo" },
  "/receive": {},
  "/orders": {},
  "/order/:id": { from: "/orders", open: openFirst('[data-card^="P-"]'), main: "Sumá un producto de ERPA" },
  "/invoices": {},
  "/sales": {},
  "/customers": { main: "Buscá un cliente por nombre" },
  "/customer/:id": { from: "/customers", open: openFirst("tbody [data-mark-main]") },
  "/expenses": {},
  "/payslips": { token: e2ePayrollToken },
  "/employees": { token: e2ePayrollToken, main: "Buscá un empleado" },
  "/business": { token: e2ePayrollToken },
  "/pay-scale": { token: e2ePayrollToken },
  "/pay-missing": { token: e2ePayrollToken },
  "/reports": {},
  "/anomalies": {},
  "/admin": { main: "Buscá un parámetro: recargo, redondeo…" },
  "/backups": {},
  "/users": { main: "Correo" },
  "/roles": {},
  "/audit": {},
  "/processes": {},
  "/secrets": {},
  "/settings": {},
  "/shortcuts": { main: "Buscá una acción o una tecla" },
  "/feedback": {},
};
// The seed has nobody employed: payslips.spec.ts walks over what it adds.
// An address of before only takes to another screen.
export const elsewhere = ["/employee/:id", "/payslip/:id", "/shop-hours"];
// Without the frame: only Tab goes over them.
export const frameless = { "/": "Continuar con Google", "/privacidad": "consultas@ejemplo.com" };

// RF-TE-08: a window of each kind, by the button that opens it.
export const windows = [
  ["/customers", "Agregar un cliente"],
  ["/sales", "Cargar ventas en papel"],
  ["/sales", "Ver otro día"],
  ["/expenses", "Anotar un costo fijo"],
  ["/count", "Dar de baja unidades"],
  ["/sell", "Reportar un error o una mejora"],
] as const;

const isLoaded = async (page: Page): Promise<void> => {
  await page.locator("h1").first().waitFor();
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
};

export const go = async (page: Page, route: string): Promise<void> => {
  await watchReach(page);
  const { from = route, open, token } = screens[route] ?? {};
  await signedIn(page, from, token);
  await page.locator("[data-keyboard-said]").waitFor({ state: "attached" });
  await isLoaded(page);
  if (!open) return;
  await open(page);
  await page.waitForURL(new RegExp(route.replace(":id", ".")));
  await isLoaded(page);
};
