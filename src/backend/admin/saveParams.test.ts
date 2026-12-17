// Saving the parameters of Administración against the real server (CU-02, RF-CF-02..04).
import { describe, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { paramCatalog } from "@shared/admin/paramCatalog";

const post = (values: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify({ values }),
  headers: { "Content-Type": "application/json", ...headers },
});
const stored = async ({ db }: TestApp): Promise<unknown[]> =>
  db.selectFrom("param").select(["id", "value_e4"]).orderBy("id").execute();
const shown = async ({ request }: TestApp): Promise<Record<string, number>> =>
  ((await (await request("/api/admin/admin")).json()) as { values: Record<string, number> }).values;

describe("saving the parameters", () => {
  it("RF-CF-04: with nothing changed, every parameter shows its initial value and nothing is stored", async () => {
    const app = await testApp();
    const initials = Object.fromEntries(
      Object.entries(paramCatalog).map(([id, { initial }]) => [id, initial]),
    );
    expect(await shown(app)).toEqual(initials);
    expect(await stored(app)).toEqual([]);
  });

  it("RF-CF-02: a change applies to everyone and answers every value in use", async () => {
    const app = await testApp();
    const response = await app.request("/api/admin/params", post({ pcts0: 350, step1: 0.25, pay4: -5 }));
    expect(response.status).toBe(200);
    const values = (await response.json()) as Record<string, number>;
    expect(values).toMatchObject({ pcts0: 350, step1: 0.25, pay4: -5, round: 1000 });
    expect(await shown(app)).toEqual(values);
  });

  it("RF-CF-04: only the changed values are stored, in ten-thousandths of their unit", async () => {
    const app = await testApp();
    await app.request("/api/admin/params", post({ pcts0: 350, pcts1: 200, step1: 0.25 }));
    expect(await stored(app)).toEqual([
      { id: "pcts0", value_e4: 3_500_000 },
      { id: "step1", value_e4: 2500 },
    ]);
  });

  it("RF-CF-04: a value set back to its initial one leaves the table", async () => {
    const app = await testApp();
    await app.request("/api/admin/params", post({ pcts0: 350, round: 500 }));
    await app.request("/api/admin/params", post({ pcts0: 300 }));
    expect(await stored(app)).toEqual([{ id: "round", value_e4: 5_000_000 }]);
    expect(await shown(app)).toMatchObject({ pcts0: 300, round: 500 });
  });

  it("RF-CF-02: changing it again replaces the value; the others stay", async () => {
    const app = await testApp();
    await app.request("/api/admin/params", post({ round: 500, late: 3 }));
    await app.request("/api/admin/params", post({ round: 100 }));
    expect(await shown(app)).toMatchObject({ round: 100, late: 3 });
  });

  it.each([
    ["a value below its minimum", { round: -1 }],
    ["an unknown parameter", { other: 1 }],
    ["a value that is not a number", { round: "1000" }],
    ["a value too big to store", { round: 1e12 }],
  ])("CU-02: %s is rejected with 400 and nothing is stored", async (_, values) => {
    const app = await testApp();
    const response = await app.request("/api/admin/params", post({ pcts0: 350, ...values }));
    expect(response.status).toBe(400);
    expect(await stored(app)).toEqual([]);
  });

  it("CU-02: without a minimum, a negative is a discount and is stored", async () => {
    const app = await testApp();
    await app.request("/api/admin/params", post({ pay0: -10 }));
    expect(await stored(app)).toEqual([{ id: "pay0", value_e4: -100_000 }]);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is saved once", async () => {
    const app = await testApp();
    const key = { "Idempotency-Key": "round-500" };
    await app.request("/api/admin/params", post({ round: 500 }, key));
    await app.request("/api/admin/params", post({ round: 100 }));
    await app.request("/api/admin/params", post({ round: 500 }, key));
    expect(await shown(app)).toMatchObject({ round: 100 });
  });
});
