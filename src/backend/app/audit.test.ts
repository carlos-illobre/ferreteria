// Ferrebress plugged into the audit module (RF-AU-04, RF-AU-07, RF-AU-09 to RF-AU-11, ADR-0050 §3 and §4), on
// invented routes that change a declared table: who and where, done and rejected, and what writes nothing.
import { describe, expect, it, vi } from "vitest";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { sessionCookie } from "@modules/signin/server/cookies";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import { audit, auditSetup } from "./audit";
import { entriesOf } from "./auditLogFixtures";
import { auditTestModules, post } from "./auditRouteFixtures";
import { suspiciousCodes } from "./suspiciousCodes";
import { testApp } from "./testApp";

vi.mock("@shared/audit/auditTypeCatalog", async (importOriginal) =>
  (await import("./auditDeclarationFixtures")).withTestTypes(await importOriginal()),
);
vi.mock("./auditTables", async (importOriginal) =>
  (await import("./auditDeclarationFixtures")).withTestTables(await importOriginal()),
);

const asClient = { headers: { "X-Forwarded-For": "192.0.2.7" } };

describe("audit: who, what and where", () => {
  it("RF-AU-04, RF-AU-05, RF-AU-07: the session's account, the row changed, the device, the session's ref, the IP and the route", async () => {
    const test = await testApp(auditTestModules);
    expect((await test.request("/api/auditTest/save", { ...post, ...asClient })).status).toBe(200);
    const { ref } = await test.db.selectFrom("session").select("ref").executeTakeFirstOrThrow();
    const [entry] = await entriesOf(test.db);
    expect(entry).toMatchObject({
      userId: test.userId,
      at: "2026-12-16T15:00:00.000Z",
      type: "test.saved",
      group: "Pruebas",
      outcome: "done",
      outcomeCode: null,
      where: {
        device: "computer",
        sessionRef: ref,
        ip: "192.0.2.7",
        route: "POST /api/auditTest/save",
        deviceAt: null,
      },
      changes: [
        { table: "param", key: { id: "test.param" }, kind: "insert", fields: { value_e4: [null, 5] } },
      ],
      targets: [{ kind: "param", id: "test.param", name: "test.param" }],
    });
    // The screen's phrase, from the type the entry names.
    expect(auditTypeCatalog.get("test.saved")?.text(entry as AuditEntryDetail)).toBe("test.saved");
  });

  it("RF-AU-07: the session's ref signs nobody in", async () => {
    const test = await testApp(auditTestModules);
    const { ref } = await test.db.selectFrom("session").select("ref").executeTakeFirstOrThrow();
    const response = await test.request("/api/auditTest/save", {
      ...post,
      headers: { Cookie: `${sessionCookie}=${ref}` },
    });
    expect(response.status).toBe(401);
    expect(await entriesOf(test.db)).toEqual([]);
  });

  it("RF-AU-05: auditSummary changes the type and adds its counts", async () => {
    const test = await testApp(auditTestModules);
    await test.request("/api/auditTest/pending", post);
    expect(await entriesOf(test.db)).toMatchObject([{ type: "test.leftPending", counts: { params: 2 } }]);
  });

  it("RF-AU-10: a refusal of the normal flow is rejected with its code", async () => {
    const test = await testApp(auditTestModules);
    expect((await test.request("/api/auditTest/refuse/409/role_changed", post)).status).toBe(409);
    expect(await entriesOf(test.db)).toMatchObject([{ outcome: "rejected", outcomeCode: "role_changed" }]);
  });
});

describe("audit: what is no action of a person writes nothing", () => {
  it.each<[string, number, string]>([
    ["401", 401, "session_expired"],
    ["confirm_needed", 403, "confirm_needed"],
    ...suspiciousCodes.map((code): [string, number, string] => [
      code,
      code.startsWith("invalid_") ? 400 : 403,
      code,
    ]),
  ])("RF-AU-11, ADR-0050 §4: %s", async (_, status, code) => {
    const test = await testApp(auditTestModules);
    expect((await test.request(`/api/auditTest/refuse/${String(status)}/${code}`, post)).status).toBe(status);
    expect(await entriesOf(test.db)).toEqual([]);
  });

  it("ADR-0050 §4: a repeated answer of the Idempotency-Key writes no second entry", async () => {
    const test = await testApp(auditTestModules);
    const once = { ...post, headers: { "Idempotency-Key": "same-key" } };
    expect((await test.request("/api/auditTest/save", once)).status).toBe(200);
    expect((await test.request("/api/auditTest/save", once)).status).toBe(200);
    expect(await entriesOf(test.db)).toHaveLength(1);
  });

  it("RF-AU-09: without a session (an account that is not let in), nothing", async () => {
    const test = await testApp(auditTestModules);
    expect((await test.request("/api/auditTestPublic/enter", post)).status).toBe(200);
    expect(await entriesOf(test.db)).toEqual([]);
  });

  it("RF-AU-02: a write outside a route with audit leaves nothing", async () => {
    const test = await testApp(auditTestModules);
    await test.db
      .insertInto("param")
      .values({ id: "test.param", value_e4: 1, updated_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    expect(await entriesOf(test.db)).toEqual([]);
  });
});

describe("audit: what is declared", () => {
  it("RF-AU-20: a route whose edits names a table nobody declared fails when declared", () => {
    expect(() => audit("test.saved", { edits: ["audit_entry"] })).toThrow(
      "edits undeclared table audit_entry",
    );
  });

  it("ADR-0050 §3: strict outside production (here, the tests): what the module cannot read throws", () => {
    expect(auditSetup.strict).toBe(true);
  });
});
