// Tests only (ADR-0046): the server with the common invented data and the invented customers of db/seed/customers
// (Ruiz owes two purchases, one paid in part; Don Tito took a wrench at a manual price; the neighbour is blocked),
// and the requests of Clientes.
import { postJson } from "@backend/app/postJson";
import { seededApp, seededAt } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { customerIds, seed } from "@backend/db/seed/customers";
import { webpPhoto } from "@backend/reading/testReading";
import type { CustomerAccount, CustomerData, CustomerSent, CustomersData } from "@shared/customers/types";
import { idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";

export { customerIds };

export const customersApp = async (): Promise<TestApp> => {
  const app = await seededApp();
  await seed(app.db, new Date(seededAt));
  return app;
};

export const fields: CustomerSent = {
  name: "Vidriería Norte",
  description: "Vidrios a medida",
  logo: null,
  invoiceType: "B",
  cuit: null,
  canUseAccount: true,
};

export const post = (app: TestApp, action: string, body: unknown): Promise<Response> =>
  app.request(`/api/customers/${action}`, postJson(body));

// The same action sent again with the key of the first try (ADR-0028 §6).
export const postKeyed = (
  app: TestApp,
  action: string,
  sent: { body: unknown; key: string },
): Promise<Response> =>
  app.request(`/api/customers/${action}`, postJson(sent.body, { [idempotencyKeyHeader]: sent.key }));

export const answer = async <T = CustomerAccount>(response: Response): Promise<T> =>
  (await response.json()) as T;

export const listOf = async (app: TestApp): Promise<CustomersData> =>
  answer<CustomersData>(await app.request("/api/customers/customers"));

export const accountOf = async (app: TestApp, id: string): Promise<CustomerData | null> =>
  answer<CustomerData | null>(await app.request(`/api/customers/customer/${id}`));

// A made-up logo uploaded: its file name.
export const uploadLogo = async (app: TestApp, seedByte: number): Promise<string> => {
  const response = await app.request("/api/customers/logo", {
    method: "POST",
    body: webpPhoto(seedByte),
    headers: { "Content-Type": "image/webp" },
  });
  return (await answer<{ file: string }>(response)).file;
};
