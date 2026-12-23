// Saving «Datos públicos» against the real server (RF-CF-16, RF-US-13, RF-LP-02, ADR-0049 §4).
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { AdminParts } from "@shared/admin/types";

const save = (app: TestApp, body: unknown, headers: Record<string, string> = {}): Promise<Response> =>
  app.request("/api/admin/publicData", postJson(body, headers));
const shown = async ({ request }: TestApp): Promise<AdminParts["publicData"]> =>
  ((await (await request("/api/admin/admin")).json()) as AdminParts).publicData;
const stored = ({ db }: TestApp): Promise<unknown[]> =>
  db.selectFrom("public_setting").select(["id", "value"]).orderBy("id").execute();
const contact = async ({ request }: TestApp): Promise<unknown> =>
  (await request("/api/privacy/contact", { headers: { Cookie: "" } })).json();

describe("saving «Datos públicos»", () => {
  it("RF-CF-16: with nothing loaded, Administración shows both empty", async () => {
    expect(await shown(await testApp())).toEqual({ contactEmail: "", issuesRepo: "" });
  });

  it("RF-CF-16 RF-US-13: a change applies to everyone, answers both in use and Privacidad shows the email", async () => {
    const app = await testApp();
    const response = await save(app, {
      contactEmail: " Consultas@Ejemplo.com ",
      issuesRepo: "dueno/pedidos",
    });
    expect(response.status).toBe(200);
    const data = { contactEmail: "consultas@ejemplo.com", issuesRepo: "dueno/pedidos" };
    expect(await response.json()).toEqual(data);
    expect(await shown(app)).toEqual(data);
    expect(await contact(app)).toEqual({ email: "consultas@ejemplo.com" });
  });

  it("RF-CF-16: only the one sent changes; the other stays", async () => {
    const app = await testApp();
    await save(app, { contactEmail: "consultas@ejemplo.com", issuesRepo: "dueno/pedidos" });
    await save(app, { issuesRepo: "otro-dueno/lectores.v2" });
    expect(await shown(app)).toEqual({
      contactEmail: "consultas@ejemplo.com",
      issuesRepo: "otro-dueno/lectores.v2",
    });
  });

  it("ADR-0049 §4 RF-US-13: one emptied stays empty in the database, and Privacidad says to ask at the shop", async () => {
    const app = await testApp();
    await save(app, { contactEmail: "consultas@ejemplo.com" });
    await save(app, { contactEmail: "  " });
    expect(await stored(app)).toEqual([{ id: "contactEmail", value: "" }]);
    expect(await contact(app)).toEqual({ email: null });
  });

  it.each([
    ["an email without its domain", { contactEmail: "consultas@" }],
    ["a project without its owner", { issuesRepo: "pedidos" }],
    ["a project with a space", { issuesRepo: "dueno/mis pedidos" }],
    ["a project with three parts", { issuesRepo: "dueno/pedidos/otro" }],
    ["an owner that starts with a hyphen", { issuesRepo: "-dueno/pedidos" }],
    ["an email too long", { contactEmail: `${"a".repeat(250)}@ejemplo.com` }],
    ["something that is not text", { issuesRepo: 7 }],
  ])("RF-CF-16: %s is rejected with 400 and nothing is stored", async (_, body) => {
    const app = await testApp();
    expect((await save(app, body)).status).toBe(400);
    expect(await stored(app)).toEqual([]);
  });

  it("ADR-0047 §3: without «Parámetros», 403, nothing is stored and Administración does not send them", async () => {
    const app = await testApp();
    await holdOnly(app, ["users.manage"]);
    const response = await save(app, { contactEmail: "consultas@ejemplo.com" });
    expect(response.status).toBe(403);
    expect(await stored(app)).toEqual([]);
    expect(await shown(app)).toBeUndefined();
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, it is saved once", async () => {
    const app = await testApp();
    const key = { "Idempotency-Key": "public-1" };
    await save(app, { issuesRepo: "dueno/pedidos" }, key);
    await save(app, { issuesRepo: "dueno/otros" });
    await save(app, { issuesRepo: "dueno/pedidos" }, key);
    expect((await shown(app))?.issuesRepo).toBe("dueno/otros");
  });
});
