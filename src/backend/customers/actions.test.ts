// What the seller does in Clientes y cuenta corriente, against the real server (CU-14, RF-CC-01, RF-CC-06, RNF-08;
// ADR-0026 §3, ADR-0027 §2): add a customer and take it away with «Deshacer», change its details and logo.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import type { CustomerSummary } from "@shared/customers/types";
import {
  accountOf,
  answer,
  customerIds,
  customersApp,
  fields,
  listOf,
  post,
  postKeyed,
  uploadLogo,
} from "./customersFixtures";

const added = async (app: TestApp, body: unknown = fields): Promise<CustomerSummary> =>
  answer<CustomerSummary>(await post(app, "add", body));
const isStored = (app: TestApp, file: string): boolean => existsSync(join(app.filesDir, file));

describe("a new customer (POST /api/customers/add)", () => {
  it("RF-CC-01: with its invoice and the mark «puede llevar a cuenta»; the list shows it", async () => {
    const app = await customersApp();
    const customer = await added(app, { ...fields, name: " Vidriería Norte " });
    expect(customer).toMatchObject({
      ...{ name: "Vidriería Norte", initials: "VN", debt: 0, isBlocked: false, canUseAccount: true },
      ...{ lastPurchase: "Todavía no compró", daysWithoutPaying: null, logoUrl: null },
    });
    expect((await listOf(app)).customers.map(({ id }) => id)).toContain(customer.id);
  });

  it("RF-CC-01, RF-VE-03: invoice A keeps its CUIT; with B the CUIT is not kept", async () => {
    const app = await customersApp();
    const a = await added(app, { ...fields, invoiceType: "A", cuit: "30-11111111-1" });
    const b = await added(app, { ...fields, cuit: "30-11111111-1" });
    expect([a.cuit, b.cuit]).toEqual(["30-11111111-1", null]);
  });

  it("RF-CC-01: a customer without the mark buys only paying at the moment", async () => {
    expect((await added(await customersApp(), { ...fields, canUseAccount: false })).canUseAccount).toBe(
      false,
    );
  });

  it("ADR-0026 §1: its logo, uploaded first as WebP, is shown by its address", async () => {
    const app = await customersApp();
    const logo = await uploadLogo(app, 7);
    expect((await added(app, { ...fields, logo })).logoUrl).toBe(`/api/files/${logo}`);
  });

  it.each([
    ["without a name", { ...fields, name: "  " }, 400],
    ["with a logo that is not a file name", { ...fields, logo: "../x.webp" }, 400],
    ["with a logo never uploaded", { ...fields, logo: `${"a".repeat(64)}.webp` }, 400],
  ])("RF-CC-01: %s it is not saved", async (_, body, status) => {
    const app = await customersApp();
    expect((await post(app, "add", body)).status).toBe(status);
    expect((await listOf(app)).customers).toHaveLength(5);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is added once", async () => {
    const app = await customersApp();
    const sent = { body: fields, key: "add-1" };
    const answers = [await postKeyed(app, "add", sent), await postKeyed(app, "add", sent)];
    const [first, second] = await Promise.all(answers.map((each) => answer<CustomerSummary>(each)));
    expect([second?.id, (await listOf(app)).customers.length]).toEqual([first?.id, 6]);
  });
});

describe("«Deshacer» of a new customer (POST /api/customers/remove)", () => {
  it("RNF-08, ADR-0026 §3: the new customer goes, and its logo with it", async () => {
    const app = await customersApp();
    const logo = await uploadLogo(app, 8);
    const { id } = await added(app, { ...fields, logo });
    expect(await answer(await post(app, "remove", { customerId: id }))).toEqual({ customerId: id });
    expect([(await listOf(app)).customers.length, isStored(app, logo)]).toEqual([5, false]);
  });

  it("RNF-08: one already gone is fine (a retried «Deshacer»)", async () => {
    expect((await post(await customersApp(), "remove", { customerId: "nadie" })).status).toBe(200);
  });

  it("RF-CC-06: one with purchases or payments keeps its history: 409", async () => {
    const response = await post(await customersApp(), "remove", { customerId: customerIds.ruiz });
    expect([response.status, (await answer<{ code: string }>(response)).code]).toEqual([
      409,
      "customer_in_use",
    ]);
  });
});

describe("a customer's details (POST /api/customers/save)", () => {
  it("RF-CC-01: the details as the seller left them; «Deshacer» sends the ones before", async () => {
    const app = await customersApp();
    const before = (await accountOf(app, customerIds.ruiz))?.account.customer;
    const saved = await answer(
      await post(app, "save", { customerId: customerIds.ruiz, ...fields, name: "Ruiz e hijos" }),
    );
    expect([saved.customer.name, saved.customer.description, saved.customer.debt]).toEqual([
      "Ruiz e hijos",
      "Vidrios a medida",
      78946,
    ]);
    const back = {
      customerId: customerIds.ruiz,
      ...fields,
      name: before?.name,
      description: before?.description,
    };
    expect((await answer(await post(app, "save", back))).customer.name).toBe("Plomería Ruiz");
  });

  it("ADR-0026 §3: a new logo replaces the one before, whose file is deleted; taken out, it is deleted too", async () => {
    const app = await customersApp();
    const [first, second] = [await uploadLogo(app, 1), await uploadLogo(app, 2)];
    const save = (logo: string | null) =>
      post(app, "save", { customerId: customerIds.gomez, ...fields, logo });
    await save(first);
    expect((await answer(await save(second))).customer.logoUrl).toBe(`/api/files/${second}`);
    expect([isStored(app, first), isStored(app, second)]).toEqual([false, true]);
    await save(null);
    expect(isStored(app, second)).toBe(false);
  });

  it("ADR-0026 §6: a logo another customer still shows is kept", async () => {
    const app = await customersApp();
    const logo = await uploadLogo(app, 3);
    await added(app, { ...fields, logo });
    await post(app, "save", { customerId: customerIds.gomez, ...fields, logo });
    await post(app, "save", { customerId: customerIds.gomez, ...fields, logo: null });
    expect(isStored(app, logo)).toBe(true);
  });

  it("CU-14: no such customer: 404", async () => {
    expect((await post(await customersApp(), "save", { customerId: "nadie", ...fields })).status).toBe(404);
  });
});
