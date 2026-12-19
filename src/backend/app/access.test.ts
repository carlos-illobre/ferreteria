// The routes' guard as Ferrebress plugs it in (ADR-0047 §3, §4): the permissions are read on every request, so a
// role or a permission taken away applies on the next one (RF-US-24), and the account says what it may do now.
import { describe, expect, it } from "vitest";
import { holdOnly } from "./permissionFixtures";
import { testApp } from "./testApp";

const permissionsOf = async (request: (path: string) => Promise<Response>): Promise<unknown> =>
  ((await (await request("/api/login/account")).json()) as { permissions: unknown }).permissions;

describe("the permissions of each request", () => {
  it("RF-US-24: a permission taken away applies on the next request, and one given too", async () => {
    const test = await testApp();
    expect((await test.request("/api/reports/reports")).status).toBe(200);
    await holdOnly(test, ["sell.charge"]);
    const refused = await test.request("/api/reports/reports");
    expect(refused.status).toBe(403);
    expect(await refused.json()).toMatchObject({ code: "no_permission", permission: "reports.view" });
    await holdOnly(test, ["reports.view"]);
    expect((await test.request("/api/reports/reports")).status).toBe(200);
  });

  it("ADR-0047 §4, RF-US-15: the account lists what it may do now, with what each needs, in the catalogue's order", async () => {
    const test = await testApp();
    await holdOnly(test, ["customers.charge", "sales.void"]);
    expect(await permissionsOf(test.request)).toEqual([
      "customers.view",
      "customers.charge",
      "sales.view",
      "sales.void",
    ]);
  });

  it("RF-US-23: an account without roles signs in all the same, with no permission", async () => {
    const test = await testApp();
    await holdOnly(test, []);
    expect(await permissionsOf(test.request)).toEqual([]);
  });
});
