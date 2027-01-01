// End-to-end tests of what is said about a report (CU-17, RF-EM-05 to RF-EM-08): a report sent without its form, its row in the list,
// its side card, and a comment written.
import { expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { e2eBarePhoneToken } from "./e2eSession";
import { phoneContext } from "./phoneContext";
import { signedIn } from "./signedIn";

// Sent by whoever is in, on their open Sugerencias; each test has its own message.
const send = async (page: Page, kind: "error" | "idea", message: string): Promise<void> => {
  const data = { kind, message, from: "Vender", fromPath: "/sell", shots: [] };
  const headers = { "Idempotency-Key": crypto.randomUUID(), Origin: new URL(page.url()).origin };
  expect((await page.request.post("/api/feedback/send", { data, headers })).ok()).toBe(true);
  await page.reload();
};

// The seller's phone, who never reviews them, with a report of their own.
const sellerWith = async (browser: Browser, message: string): Promise<Page> => {
  const phone = await (await phoneContext(browser)).newPage();
  await signedIn(phone, "/feedback", e2eBarePhoneToken);
  await send(phone, "error", message);
  return phone;
};
const row = (page: Page, message: string): Locator =>
  page.getByRole("button", { name: new RegExp(`^${message}`) });
const side = (page: Page): Locator => page.locator("aside").filter({ has: page.getByRole("heading") });
const write = async (place: Locator, text: string): Promise<void> => {
  await place.getByLabel("Escribí un comentario").fill(text);
  await place.getByRole("button", { name: "Comentar", exact: true }).click();
  await expect(place.getByRole("listitem").filter({ hasText: text })).toBeVisible();
  await expect(place.getByLabel("Escribí un comentario")).toHaveValue("");
};
const named = (text: string): string => `${text} ${test.info().repeatEachIndex + 1}`;

export const reportSteps = { send, sellerWith, row, side, write, named };
