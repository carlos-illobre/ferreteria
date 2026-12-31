// S4 SRV-1, SRV-12, RF-AU-01, RF-AU-08 (ADR-0050 §4): a change of power never happens without its entry: whoever ends
// the session, the role or the account in the middle of the action, the entry says who, what and why as it was when
// it started; and a body held back does not let an action run once its session is over.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { entriesOf } from "./auditLogFixtures";
import { saveIssuesRepo } from "./issuesRepoFixtures";
import { holdOnly } from "./permissionFixtures";
import { postJson } from "./postJson";
import { addPerson } from "./roleFixtures";
import { testApp, type TestApp } from "./testApp";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const confirmed = async (): Promise<TestApp> => {
  const app = await testApp();
  await app.db
    .updateTable("session")
    .set({ confirmed_until: "2026-12-16T15:04:00.000Z", confirmed_with: "phone" })
    .execute();
  return app;
};
const confirmation = { method: "phone", at: "2026-12-16T14:59:00.000Z" };

const entryOf = async ({ db }: TestApp, type: string): Promise<AuditEntryDetail | undefined> =>
  (await entriesOf(db)).find((entry) => entry.type === type);

const rolesOf = ({ db }: TestApp, userId: string) =>
  db.selectFrom("user_role").select("role_id").where("user_id", "=", userId).execute();

// A request whose body arrives only when released.
const held = (
  body: unknown,
  headers: Record<string, string> = {},
): [init: RequestInit, release: () => void] => {
  const bytes = new TextEncoder().encode(JSON.stringify(body));
  let release = (): void => undefined;
  const gate = new Promise<void>((resolve) => (release = resolve));
  const stream = new ReadableStream({
    pull: async (control) => {
      await gate;
      control.enqueue(bytes);
      control.close();
    },
  });
  const init = postJson({}, { "Content-Length": String(bytes.byteLength), ...headers });
  return [{ ...init, body: stream, duplex: "half" } as RequestInit, release];
};

// The request already waits for its body.
const underWay = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));

// What ends in the middle, by another request.
const endings = {
  "the session": async (app: TestApp) => void (await app.request("/api/login/signOut", postJson({}))),
  "the account": async ({ db, userId }: TestApp) =>
    void (await db
      .updateTable("authorized_user")
      .set({ removed_at: "2026-12-16T15:00:00.000Z" })
      .where("id", "=", userId)
      .execute()),
  "the role": async ({ db, userId }: TestApp) =>
    void (await db.deleteFrom("user_role").where("user_id", "=", userId).execute()),
};

// GitHub takes the key it is asked to test; `first` runs while the server waits for its first answer.
const githubThat = (first: () => Promise<void>) => {
  const once = vi.fn(first);
  vi.stubGlobal("fetch", async (url: string) => {
    if (once.mock.calls.length === 0) await once();
    return Response.json(url.includes("/labels?") ? [{ name: "bug" }] : { has_issues: true });
  });
  return once;
};

describe("an action whose session ends midway", () => {
  it.each(Object.entries(endings))(
    "S4 SRV-1: %s over while the body is held back: the role is not given",
    async (_, end) => {
      const app = await confirmed();
      const email = await addPerson(app, { id: "p1" });
      const [init, release] = held({ email, roleId: "superAdmin" });
      const giving = app.request("/api/admin/giveRole", init);
      await underWay();
      await end(app);
      release();
      expect((await giving).status).toBeGreaterThanOrEqual(401);
      expect(await rolesOf(app, "p1")).toEqual([]);
    },
  );

  it("S4 SRV-1: a change sent under a file's type, whose body is not read first, is refused", async () => {
    const app = await confirmed();
    const email = await addPerson(app, { id: "p1" });
    const [init, release] = held({ email, roleId: "superAdmin" }, { "Content-Type": "image/webp" });
    const giving = app.request("/api/admin/giveRole", init);
    await underWay();
    await endings["the session"](app);
    release();
    expect((await giving).status).toBe(400);
    expect(await rolesOf(app, "p1")).toEqual([]);
  });

  it.each(Object.entries(endings))(
    "S4 SRV-1, RF-AU-08: %s over while a key is tested: its entry says who, the role and how it confirmed",
    async (_, end) => {
      const app = await confirmed();
      await saveIssuesRepo(app.db);
      const ending = githubThat(() => end(app));
      const key = { secret: "githubIssuesToken", value: "github_pat_inventado1234" };
      expect((await app.request("/api/secrets/save", postJson(key))).status).toBeLessThan(500);
      expect(ending).toHaveBeenCalledOnce();
      expect(await entryOf(app, "secrets.saved")).toMatchObject({
        userId: app.userId,
        reasons: [{ permission: "secrets.manage", grantedBy: [{ roleId: "superAdmin" }], confirmation }],
      });
    },
  );
});

describe("an action that takes away its own reason", () => {
  it("S4 SRV-12: taking one's own role still says which role let them", async () => {
    const app = await confirmed();
    await holdOnly(app, ["users.roles", "users.rolesSelf"]);
    const [{ role_id: roleId }] = (await rolesOf(app, app.userId)) as [{ role_id: string }];
    // It manages roles: only a SuperAdministrador takes it, also from themselves (RF-US-17).
    await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
    const body = { email: "user@example.com", roleId };
    expect((await app.request("/api/admin/takeRole", postJson(body))).status).toBe(200);
    expect(await rolesOf(app, app.userId)).toEqual([expect.objectContaining({ role_id: "superAdmin" })]);
    const { reasons } = (await entryOf(app, "admin.roleTaken")) as AuditEntryDetail;
    const given = reasons.map(({ permission, grantedBy }) => [permission, grantedBy[0]?.roleId]);
    expect(given).toContainEqual(["fixed.giveAdmin", "superAdmin"]);
    expect(reasons.map(({ grantedBy }) => grantedBy.length)).not.toContain(0);
  });
});
