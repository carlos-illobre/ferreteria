// The device's instant of an action that left it before arriving (RF-AU-06, ADR-0050 §4, RNF-15): the Acted-At
// header, believed from 8 days before to 5 minutes after the server's clock (2026-12-16T15:00:00.000Z here).
import { describe, expect, it, vi } from "vitest";
import { actedAtHeader } from "@modules/audit/shared/actedAtHeader";
import { entriesOf } from "./auditLogFixtures";
import { auditTestModules, post } from "./auditRouteFixtures";
import { testApp } from "./testApp";

vi.mock("@shared/audit/auditTypeCatalog", async (importOriginal) =>
  (await import("./auditDeclarationFixtures")).withTestTypes(await importOriginal()),
);
vi.mock("./auditTables", async (importOriginal) =>
  (await import("./auditDeclarationFixtures")).withTestTables(await importOriginal()),
);

const deviceAtOf = async (actedAt: string): Promise<string | null | undefined> => {
  const test = await testApp(auditTestModules);
  const response = await test.request("/api/auditTest/save", {
    ...post,
    headers: { [actedAtHeader]: actedAt },
  });
  expect(response.status).toBe(200);
  const [entry] = await entriesOf(test.db);
  expect(entry?.at).toBe("2026-12-16T15:00:00.000Z");
  return entry?.where.deviceAt;
};

describe("audit: when, according to the device (RF-AU-06)", () => {
  it("RF-AU-06, RF-GE-03: a charge that waited two days for the connection keeps when «Cobrar» was tried", async () => {
    expect(await deviceAtOf("2026-12-14T11:30:00.000Z")).toBe("2026-12-14T11:30:00.000Z");
  });

  it("RF-AU-06, RF-US-29: what goes again after confirming keeps the instant of its first try", async () => {
    expect(await deviceAtOf("2026-12-16T14:58:00.000Z")).toBe("2026-12-16T14:58:00.000Z");
  });

  it.each([
    ["exactly 8 days before", "2026-12-08T15:00:00.000Z"],
    ["exactly 5 minutes after", "2026-12-16T15:05:00.000Z"],
  ])("RNF-15: the window's edges count (%s)", async (_, actedAt) => {
    expect(await deviceAtOf(actedAt)).toBe(actedAt);
  });

  it.each([
    ["more than 8 days before", "2026-12-08T14:59:59.999Z"],
    ["more than 5 minutes after", "2026-12-16T15:05:00.001Z"],
    ["not an instant", "yesterday"],
    ["empty", ""],
  ])("RF-AU-06: an instant outside the window is none (%s)", async (_, actedAt) => {
    expect(await deviceAtOf(actedAt)).toBeNull();
  });

  it("RF-AU-06: any way of writing the instant is kept as the server writes instants", async () => {
    expect(await deviceAtOf("2026-12-16T11:58:00-03:00")).toBe("2026-12-16T14:58:00.000Z");
  });
});
