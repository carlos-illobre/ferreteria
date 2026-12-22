// Google again before a change of power as Ferrebress mounts it (RF-US-29; ADR-0047 §8, ADR-0053 §4, ADR-0050 §4),
// through its own server, Google made up: only this session asks for it, from the app, to go back to a screen of the
// app; the return confirms it for Ferrebress's confirmationMinutes, within its googleFreshSeconds (RF-CF-17), keeping
// that it was Google. The operations themselves: the module's own tests.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import { securityLimits } from "@shared/security/securityLimits";
import { confirmWithGoogle } from "./testGoogle";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// testApp's clock, in seconds: Google asked for the account at that moment.
const justNow = Date.parse("2026-12-16T15:00:00.000Z") / 1000;
const own = { email: "user@example.com", authTime: justNow };
const confirmation = async ({ db }: TestApp): Promise<object | undefined> =>
  db.selectFrom("session").select(["confirmed_until", "confirmed_with"]).executeTakeFirst();
const startFrom = (app: TestApp, headers: Record<string, string>): Promise<Response> =>
  app.request("/api/login/confirm/google", {
    method: "POST",
    body: JSON.stringify({ back: "/admin" }),
    headers: { "Content-Type": "application/json", ...headers },
  });

describe("confirming with Google in Ferrebress", () => {
  it("RF-US-29, RF-CF-17, ADR-0050 §4: back on the screen, confirmed by Google for confirmationMinutes", async () => {
    const app = await testApp();
    const { callback } = await confirmWithGoogle(app, { ...own, back: "/roles" });
    expect(callback.headers.get("Location")).toBe("/roles?google=confirmed");
    expect(await confirmation(app)).toEqual({
      confirmed_until: new Date((justNow + securityLimits.confirmationMinutes * 60) * 1000).toISOString(),
      confirmed_with: "google",
    });
  });

  it("RF-US-29, RF-CF-17: Google asked for the account googleFreshSeconds ago: still confirmed; one more, not", async () => {
    const fresh = securityLimits.googleFreshSeconds;
    const backTo = async (authTime: number): Promise<string | null> =>
      (await confirmWithGoogle(await testApp(), { ...own, authTime })).callback.headers.get("Location");
    expect(await backTo(justNow - fresh)).toBe("/admin?google=confirmed");
    expect(await backTo(justNow - fresh - 1)).toBe("/admin?google=notConfirmed");
  });

  it.each(["https://other.example/admin", "//other.example", "/admin?x=1", ""])(
    "RNF-29: goes back only to a screen of the app, never to %j",
    async (back) => {
      const { start } = await confirmWithGoogle(await testApp(), { ...own, back });
      expect([start.status, await start.json()]).toMatchObject([400, { code: "invalid_body" }]);
    },
  );

  it("RF-US-29, audit S1 SRV-6: a link from another site cannot start it: only this session, from the app", async () => {
    const app = await testApp();
    const asLink = await app.request("/api/login/google?confirm=1&back=/admin", { headers: { Cookie: "" } });
    expect(asLink.headers.get("Location")).toBeNull();
    expect((await startFrom(app, { Origin: "https://other.example" })).status).toBe(403);
    expect((await startFrom(app, { Cookie: "" })).status).toBe(401);
  });
});
