// The categories of fixed costs in Administración, against the real server (CU-02, RF-CF-04, RF-RE-03).
import { describe, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";

const initial = ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"];
const post = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...headers },
});
const categories = async ({ request }: TestApp): Promise<unknown> =>
  ((await (await request("/api/admin/admin")).json()) as { categories: unknown }).categories;

describe("categories of fixed costs", () => {
  it("RF-RE-03: the five initial ones, in their order", async () => {
    expect(await categories(await testApp())).toEqual(initial);
  });

  it("RF-RE-03: one is added at the end", async () => {
    const app = await testApp();
    const response = await app.request("/api/admin/addCategory", post({ name: " Seguros ", position: 5 }));
    expect(await response.json()).toEqual([...initial, "Seguros"]);
  });

  it("RF-RE-03: one taken out is put back at its place («Deshacer»)", async () => {
    const app = await testApp();
    expect(await (await app.request("/api/admin/removeCategory", post({ name: "Sueldos" }))).json()).toEqual(
      initial.filter((name) => name !== "Sueldos"),
    );
    await app.request("/api/admin/addCategory", post({ name: "Sueldos", position: 1 }));
    expect(await categories(app)).toEqual(initial);
  });

  it("RF-RE-03: «Otros» cannot be taken out (409); it stays in its place", async () => {
    const app = await testApp();
    const response = await app.request("/api/admin/removeCategory", post({ name: "Otros" }));
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "category_kept" });
    expect(await categories(app)).toEqual(initial);
  });

  it("RF-RE-03: one already listed stays where it is, once", async () => {
    const app = await testApp();
    await app.request("/api/admin/addCategory", post({ name: "Alquiler", position: 4 }));
    expect(await categories(app)).toEqual(initial);
  });

  it.each([
    ["an empty name", { name: "  ", position: 0 }],
    ["a place that is not a whole number", { name: "Seguros", position: 1.5 }],
    ["a negative place", { name: "Seguros", position: -1 }],
  ])("RF-RE-03: %s is rejected with 400", async (_, body) => {
    const app = await testApp();
    expect((await app.request("/api/admin/addCategory", post(body))).status).toBe(400);
    expect(await categories(app)).toEqual(initial);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is done once", async () => {
    const app = await testApp();
    const key = { "Idempotency-Key": "add-seguros" };
    await app.request("/api/admin/addCategory", post({ name: "Seguros", position: 5 }, key));
    await app.request("/api/admin/removeCategory", post({ name: "Seguros" }));
    await app.request("/api/admin/addCategory", post({ name: "Seguros", position: 5 }, key));
    expect(await categories(app)).toEqual(initial);
  });
});
