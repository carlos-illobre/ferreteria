// Saving «Datos públicos» against the real server (RF-CF-16, RF-US-13, ADR-0049 §4): the email Privacidad shows. The
// GitHub project of the requests is not here: Claves de servicios sets it (S3 SRV-2, secrets/issuesRepo.test.ts).
import { describe, expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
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
  it("RF-CF-16: with nothing loaded, Administración shows it empty, and never the requests' project", async () => {
    const app = await testApp();
    await saveIssuesRepo(app.db);
    expect(await shown(app)).toEqual({ contactEmail: "" });
  });

  it("RF-CF-16 RF-US-13: a change applies to everyone, answers both in use and Privacidad shows the email", async () => {
    const app = await testApp();
    const response = await save(app, { contactEmail: " Consultas@Ejemplo.com " });
    expect(response.status).toBe(200);
    const data = { contactEmail: "consultas@ejemplo.com" };
    expect(await response.json()).toEqual(data);
    expect(await shown(app)).toEqual(data);
    expect(await contact(app)).toMatchObject({ email: "consultas@ejemplo.com" });
  });

  it("ADR-0049 §4 RF-US-13: one emptied stays empty in the database, and Privacidad says to ask at the shop", async () => {
    const app = await testApp();
    await save(app, { contactEmail: "consultas@ejemplo.com" });
    await save(app, { contactEmail: "  " });
    expect(await stored(app)).toEqual([{ id: "contactEmail", value: "" }]);
    expect(await contact(app)).toMatchObject({ email: null });
  });

  it.each([
    ["an email without its domain", { contactEmail: "consultas@" }],
    ["an email too long", { contactEmail: `${"a".repeat(250)}@ejemplo.com` }],
    ["something that is not text", { contactEmail: 7 }],
    ["S3 SRV-2: the requests' project, set only in Claves de servicios", { issuesRepo: "dueno/pedidos" }],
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
    await save(app, { contactEmail: "uno@ejemplo.com" }, key);
    await save(app, { contactEmail: "otro@ejemplo.com" });
    await save(app, { contactEmail: "uno@ejemplo.com" }, key);
    expect((await shown(app))?.contactEmail).toBe("otro@ejemplo.com");
  });
});
