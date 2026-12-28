// Who is asking (ADR-0031 §2, ADR-0043 §4; RF-US-05, RF-US-09, RF-US-10, RF-US-29, RF-US-31): only a live, unlocked
// session of an account the host still has gets through; the session of an account taken away is told apart from one
// that ended.
import { describe, expect, it } from "vitest";
import { testHost, type TestHost } from "./signinFixtures";

const daysAfter = (days: number, ms = 0): string =>
  new Date(Date.parse("2026-12-16T15:00:00.000Z") + days * 86_400_000 + ms).toISOString();

const failureOf = async (host: TestHost, cookie: string): Promise<{ status: number; code: unknown }> => {
  const response = await host.send("/me", cookie);
  return { status: response.status, code: ((await response.json()) as { code: unknown }).code };
};

describe("session check", () => {
  it("ADR-0031 §2: the routes see who asks, on which device", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    expect(await (await host.send("/me", cookie)).json()).toEqual({
      userId: "u1",
      email: "usuario1@ejemplo.com",
      device: "computer",
      isConfirmed: false,
      ref: expect.any(String),
    });
  });

  it("ADR-0031 §2: findSession says the same without refusing", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "phone");
    expect(await (await host.send("/who", cookie)).json()).toMatchObject({ userId: "u1", device: "phone" });
    host.setNow("2026-12-17T00:00:00.000Z");
    const response = await host.send("/who", cookie);
    expect([response.status, await response.json()]).toEqual([200, null]);
  });

  it.each([
    ["without the cookie", ""],
    ["with a token that is not a session", "__Host-session=forged"],
  ])("ADR-0043 §4: a request %s gets 401 session_expired", async (_, cookie) => {
    const host = await testHost();
    const response = await host.send("/me", cookie);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: "session_expired", message: "Sign in again." });
  });

  it("RF-US-05: the computer's session ends after its 7 days", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    host.setNow(daysAfter(7, -1));
    expect((await host.send("/me", cookie)).status).toBe(200);
    host.setNow(daysAfter(7));
    expect(await failureOf(host, cookie)).toEqual({ status: 401, code: "session_expired" });
  });

  it("RF-US-09: the phone stays unlocked until the host's end of the day; the next day it asks again (401)", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "phone");
    host.setNow("2026-12-16T23:59:59.000Z");
    expect((await host.send("/me", cookie)).status).toBe(200);
    host.setNow("2026-12-17T00:00:00.000Z");
    expect(await failureOf(host, cookie)).toEqual({ status: 401, code: "session_expired" });
  });

  it("RF-US-09: after 30 days the phone's session ends, even unlocked", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "phone");
    await host.db
      .updateTable("session")
      .set({ unlocked_until: `${daysAfter(30).slice(0, 10)}T23:59:59.999Z` })
      .execute();
    host.setNow(daysAfter(30, -1));
    expect((await host.send("/me", cookie)).status).toBe(200);
    host.setNow(daysAfter(30));
    expect((await host.send("/me", cookie)).status).toBe(401);
  });

  it("RF-US-29: the session is confirmed only while its confirmation lasts", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    await host.db.updateTable("session").set({ confirmed_until: "2026-12-16T15:05:00.000Z" }).execute();
    const isConfirmed = async (): Promise<unknown> =>
      ((await (await host.send("/me", cookie)).json()) as { isConfirmed: unknown }).isConfirmed;
    expect(await isConfirmed()).toBe(true);
    host.setNow("2026-12-16T15:05:00.000Z");
    expect(await isConfirmed()).toBe(false);
  });

  it("RF-US-31: the session of an account the host took away gets 401 account_removed", async () => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "phone");
    host.accounts.set("u1", { email: "usuario1@ejemplo.com", isRemoved: true });
    expect(await failureOf(host, cookie)).toEqual({ status: 401, code: "account_removed" });
  });

  it.each<[string, (host: TestHost) => void]>([
    ["belongs to an account the host does not know", (host) => host.accounts.clear()],
    [
      "ended, of an account authorized again since",
      (host) => {
        host.setNow(daysAfter(7));
        host.accounts.set("u1", { email: "usuario1@ejemplo.com", isRemoved: false });
      },
    ],
  ])("RF-US-31: a session that %s gets 401 session_expired", async (_, change) => {
    const host = await testHost();
    const { cookie } = await host.enter("u1", "computer");
    change(host);
    expect(await failureOf(host, cookie)).toEqual({ status: 401, code: "session_expired" });
  });
});
