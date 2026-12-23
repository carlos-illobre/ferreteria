// The harness of the Facturas tests (ADR-0046): the real server with three made-up suppliers, and how the tests
// post an action, read a photo and list the screen.
import { readdirSync } from "node:fs";
import { testApp, type TestApp } from "@backend/app/testApp";
import { webpPhoto } from "@backend/reading/testReading";
import type { InvoicesData } from "@shared/invoices/types";
import { idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";

export interface InvoicesApp extends TestApp {
  post: (path: string, body: unknown, key?: string) => Promise<Response>;
  readPhoto: () => Promise<Response>;
  screen: () => Promise<InvoicesData>;
  files: () => string[];
  supplierIds: Record<string, string>;
}

const suppliers = ["Bulonera Sur", "Pinturas del Oeste", "Ferrosur"];

export const testInvoices = async (): Promise<InvoicesApp> => {
  const app = await testApp();
  const rows = suppliers.map((name, index) => ({
    id: `s${index}`,
    name,
    created_at: "2026-12-01T12:00:00.000Z",
  }));
  await app.db.insertInto("supplier").values(rows).execute();
  return {
    ...app,
    supplierIds: Object.fromEntries(rows.map(({ id, name }) => [name, id])),
    post: (path, body, key) =>
      app.request(`/api/invoices/${path}`, {
        method: "POST",
        body: JSON.stringify(body),
        headers: { "Content-Type": "application/json", ...(key ? { [idempotencyKeyHeader]: key } : {}) },
      }),
    readPhoto: () =>
      app.request("/api/invoices/read", {
        method: "POST",
        body: webpPhoto(7),
        headers: { "Content-Type": "image/webp" },
      }),
    screen: async () => (await app.request("/api/invoices/invoices")).json() as Promise<InvoicesData>,
    files: () => readdirSync(app.filesDir),
  };
};
