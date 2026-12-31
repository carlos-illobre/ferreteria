// CU-19 RF-US-38: what the tests of «Qué puede hacer» do: open it, change the roles of the account without them, and be another device.
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { e2eNoRolesEmail } from "./e2eSession";
import { signedIn } from "./signedIn";

export const PERSON = "usuario2@ejemplo.com";

// The card beside the list: the innermost block with that heading.
export const panel = (page: Page, title = "Qué puede hacer"): Locator =>
  page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) })
    .last();
export const choose = async (page: Page, email: string): Promise<void> => {
  await page.locator("[data-mark-main]").filter({ hasText: email }).click();
};
export const post = async (page: Page, action: "giveRole" | "takeRole", roleId: string): Promise<void> => {
  const answer = await page.request.post(`/api/admin/${action}`, {
    data: { email: e2eNoRolesEmail, roleId },
    headers: { "Idempotency-Key": crypto.randomUUID(), Origin: new URL(page.url()).origin },
  });
  expect(answer.status()).toBe(200);
};
export const otherDevice = async (browser: Browser, token: string): Promise<Page> => {
  const baseURL = String(test.info().project.use.baseURL);
  const page = await (await browser.newContext({ baseURL, serviceWorkers: "block" })).newPage();
  await signedIn(page, "/users", token);
  return page;
};
export const pathOf = async (page: Page): Promise<string> => {
  const { users } = (await (await page.request.get("/api/admin/admin")).json()) as {
    users: { id: string; email: string }[];
  };
  return `/api/admin/userAccess?id=${users.find(({ email }) => email === PERSON)?.id ?? ""}`;
};
export const roleId = async (page: Page, name: string): Promise<string> => {
  const { roles } = (await (await page.request.get("/api/roles/roles")).json()) as {
    roles: { id: string; name: string }[];
  };
  return roles.find((role) => role.name === name)?.id ?? "";
};

// The page hidden, or seen again.
export const turn = (page: Page, state: "hidden" | "visible"): Promise<void> =>
  page.evaluate((to) => {
    Object.defineProperty(document, "visibilityState", { value: to, configurable: true });
    Object.defineProperty(document, "hidden", { value: to === "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  }, state);
