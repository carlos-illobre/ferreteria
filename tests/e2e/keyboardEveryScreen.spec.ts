// RF-TE-02, RF-TE-04, RF-TE-38, CU-24: on every screen, whatever can be clicked is reached with Tab, and every row, section
// and tab with the arrows. A new screen that is not here fails too.
import { readdirSync, readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { missedByTab, watchReach } from "./keyboardReach";
import { e2ePayrollToken } from "./e2eSession";
import { tabAround, tabThrough, walkAll } from "./keyboardWalks";
import { signedIn } from "./signedIn";

const openFirst = (selector: string) => (page: Page) => page.locator(selector).first().click();

// CU-27: the seed keeps no files, so there is no sheet to see until one is uploaded.
const openSheet = async (page: Page): Promise<void> => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Elegir archivo" }).click();
  await (
    await chooser
  ).setFiles({ name: "sin-lector.csv", mimeType: "text/csv", buffer: Buffer.from("Uno,1\nDos,2") });
  await page.getByRole("button", { name: "Ver sin-lector.csv" }).first().click();
};

// Each screen by its route; the ones of one thing (a customer), from the list that opens them.
interface Way {
  from?: string;
  open?: (page: Page) => Promise<void>;
  token?: string;
}
const screens: Record<string, Way> = {
  "/sell": {},
  "/lists": {},
  "/lists/sheet/:id": { from: "/lists", open: openSheet },
  "/catalog": {},
  "/price-history": {},
  "/product/:id": { from: "/price-history", open: openFirst("tbody [data-mark-main]") },
  "/count": {},
  "/receive": {},
  "/orders": {},
  "/order/:id": { from: "/orders", open: openFirst('[data-card^="P-"]') },
  "/invoices": {},
  "/sales": {},
  "/customers": {},
  "/customer/:id": { from: "/customers", open: openFirst("tbody [data-mark-main]") },
  "/expenses": {},
  "/payslips": { token: e2ePayrollToken },
  "/employees": { token: e2ePayrollToken },
  "/business": { token: e2ePayrollToken },
  "/pay-scale": { token: e2ePayrollToken },
  "/pay-missing": { token: e2ePayrollToken },
  "/reports": {},
  "/anomalies": {},
  "/admin": {},
  "/shop-hours": {},
  "/users": {},
  "/roles": {},
  "/audit": {},
  "/processes": {},
  "/secrets": {},
  "/settings": {},
  "/shortcuts": {},
  "/feedback": {},
};
// The seed has nobody employed: payslips.spec.ts walks over what it adds.
const elsewhere = ["/employee/:id", "/payslip/:id"];
// Without the frame: only Tab goes over them.
const frameless = { "/": "Continuar con Google", "/privacidad": "consultas@ejemplo.com" };

const isLoaded = async (page: Page): Promise<void> => {
  await page.locator("h1").first().waitFor();
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
};

const go = async (page: Page, route: string): Promise<void> => {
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

test("every screen of the application is here", () => {
  const folder = "src/frontend/app/routes";
  const files = readdirSync(folder).map((file) => readFileSync(`${folder}/${file}`, "utf8"));
  const routes = files.flatMap((text) => /path: "([^"]+)"/.exec(text)?.[1] ?? []);
  const here = [...Object.keys(screens), ...Object.keys(frameless), ...elsewhere];
  expect(here.sort()).toEqual(routes.sort());
});

for (const route of Object.keys(screens)) {
  test(`${route}: Tab gets to everything that can be clicked, and the arrows to every row`, async ({
    page,
  }) => {
    await go(page, route);
    // The computer's screen never goes past the window without scrolling somewhere: what is below would be out of reach.
    // Asked again until the cards have come in: while they do, they are a little bigger.
    const cut = (): Promise<number> =>
      page.locator("[data-screen]").evaluate((screen) => screen.scrollHeight - screen.clientHeight);
    await expect.poll(cut).toBeLessThanOrEqual(1);
    await walkAll(page);
  });
}

for (const [route, ready] of Object.entries(frameless)) {
  test(`${route}: Tab gets to everything that can be clicked`, async ({ page }) => {
    await watchReach(page);
    await page.goto(route);
    await page.getByText(ready).first().waitFor();
    await tabThrough(page);
    expect(await missedByTab(page)).toEqual([]);
  });
}

// RF-TE-08: a window of each kind, opened with the keyboard: Tab goes round inside and gets to all of it.
for (const [route, button] of [
  ["/customers", "Agregar un cliente"],
  ["/sales", "Cargar ventas en papel"],
  ["/sales", "Ver otro día"],
  ["/expenses", "Anotar un costo fijo"],
  ["/count", "Dar de baja unidades"],
  ["/sell", "Reportar un error o una mejora"],
] as const) {
  test(`${route}, «${button}»: Tab gets to everything in the window`, async ({ page }) => {
    await go(page, route);
    await page.getByRole("button", { name: button }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("dialog").waitFor();
    await tabAround(page);
    expect(await missedByTab(page, "[role=dialog]")).toEqual([]);
  });
}
