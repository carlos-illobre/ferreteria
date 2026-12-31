// CU-19 RF-US-38 RF-US-17 RF-US-24: what somebody who may not look can learn from «Qué puede hacer», by asking and by listening,
// and odd states of the roles. Everything through real requests.
import { describe, expect, it } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { addSession, eventText, openChannel } from "@backend/app/eventsFixtures";
import { events } from "@backend/app/events";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { SignedInAccount } from "@shared/login/types";
import type { UserAccess } from "@shared/userAccess/types";

const { counter, business } = commonIds.roles;
const address = (id: string): string => `/api/admin/userAccess?id=${encodeURIComponent(id)}`;
const roleIds = async ({ db }: TestApp): Promise<string[]> =>
  (await db.selectFrom("role").select("id").execute()).map(({ id }) => id);

describe("whoever may not look", () => {
  it("RF-US-38: every other role together gets one same refusal for who exists, who does not and no account", async () => {
    const app = await testApp();
    const roles = (await roleIds(app)).filter((id) => id !== "superAdmin");
    await addPerson(app, { id: "curious", roles });
    await addPerson(app, { id: "other", roles: [counter] });
    const headers = await addSession(app, "computer", "curious");
    const answers = await Promise.all(
      ["other", "nobody", "", "curious"].map(async (id) => {
        const answer = await app.request(address(id), { headers });
        return `${answer.status} ${await answer.text()}`;
      }),
    );
    expect(new Set(answers).size).toBe(1);
    expect(answers[0]).toMatch(/^403/);
    expect((await app.request(address("other"), { headers: { Cookie: "" } })).status).toBe(401);
    const kept = JSON.stringify(await app.db.selectFrom("anomaly").selectAll().execute());
    expect(kept).not.toContain("other@");
    expect(kept).not.toContain("nobody");
  });

  it("RF-US-38: an Administrador cannot put it in a role, confirmed or not, and a row written by hand grants nothing", async () => {
    const app = await testApp();
    await addPerson(app, { id: "other" });
    await addPerson(app, { id: "boss", roles: ["admin"] });
    const headers = await addSession(app, "computer", "boss");
    const draft = { id: null, version: 0, name: "Curioso", description: "", permissions: ["users.access"] };
    const save = async (): Promise<number> => {
      const init = postJson(draft);
      const sent = { ...init, headers: { ...(init.headers as Record<string, string>), ...headers } };
      return (await app.request("/api/roles/save", sent)).status;
    };
    expect(await save()).toBe(400);
    await confirmedNow(app);
    expect(await save()).toBe(400);
    await app.db
      .insertInto("role_permission")
      .values({ role_id: counter, permission: "users.access" })
      .execute();
    await app.db.insertInto("user_role").values({ user_id: "boss", role_id: counter }).execute();
    expect((await app.request(address("other"), { headers })).status).toBe(403);
    const seen = (await (await app.request(address("boss"))).json()) as UserAccess;
    expect(seen.can.map(({ id }) => id)).not.toContain("users.access");
  });

  it("RF-US-24 RF-US-38: the one who just lost it hears no more of others, on a channel opened before", async () => {
    const app = await testApp();
    await confirmedNow(app);
    const email = await addPerson(app, { id: "was", roles: ["superAdmin", "admin"] });
    const other = await addPerson(app, { id: "other" });
    const channel = await openChannel(app, await addSession(app, "computer", "was"));
    await channel.next();
    expect((await app.request("/api/admin/takeRole", postJson({ email, roleId: "superAdmin" }))).status).toBe(
      200,
    );
    await app.request("/api/admin/giveRole", postJson({ email: other, roleId: counter }));
    await events.send("was", "accountRemoved", {});
    expect(await channel.next()).toBe(eventText("permissionsChanged", {}));
    expect(await channel.next()).toBe(eventText("accountRemoved", {}));
    await channel.close();
  });
});

describe("what it says in odd states", () => {
  const account = async (app: TestApp, headers: Record<string, string>): Promise<string[]> =>
    ((await (await app.request("/api/login/account", { headers })).json()) as SignedInAccount).permissions;

  it("RF-US-38: roles changed at once, one deleted, and the account taken away and back: always the server's own", async () => {
    const app = await testApp();
    await confirmedNow(app);
    const email = await addPerson(app, { id: "other", roles: [counter, "admin"] });
    const headers = await addSession(app, "computer", "other");
    const read = async (): Promise<UserAccess> =>
      (await (await app.request(address("other"))).json()) as UserAccess;
    const same = async (): Promise<UserAccess> => {
      const seen = await read();
      expect(seen.can.map(({ id }) => id)).toEqual(await account(app, headers));
      const named = new Set(seen.roles.map(({ id }) => id));
      expect(seen.can.every(({ roleIds: by }) => by.length > 0 && by.every((id) => named.has(id)))).toBe(
        true,
      );
      return seen;
    };
    await Promise.all([
      app.request("/api/admin/giveRole", postJson({ email, roleId: business })),
      app.request("/api/admin/takeRole", postJson({ email, roleId: counter })),
      app.request("/api/admin/giveRole", postJson({ email, roleId: "superAdmin" })),
    ]);
    expect((await same()).roles.map(({ id }) => id)).toEqual(["superAdmin", "admin", business]);
    const { version } = await app.db
      .selectFrom("role")
      .select("version")
      .where("id", "=", business)
      .executeTakeFirstOrThrow();
    const holders = (
      await app.db
        .selectFrom("user_role")
        .innerJoin("authorized_user", "authorized_user.id", "user_role.user_id")
        .select("email")
        .where("role_id", "=", business)
        .execute()
    ).map((row) => row.email);
    const gone = { id: business, version, people: holders.length, holders };
    expect((await app.request("/api/roles/delete", postJson(gone))).status).toBe(200);
    expect((await same()).roles.map(({ id }) => id)).toEqual(["superAdmin", "admin"]);
    expect((await app.request("/api/admin/removeUser", postJson({ email }))).status).toBe(200);
    expect((await app.request(address("other"))).status).toBe(404);
    await app.request("/api/admin/addUser", postJson({ email }));
    expect(await read()).toMatchObject({ roles: [], can: [] });
  });

  it("RF-US-38: one's own account, and refused once the role is gone", async () => {
    const app = await testApp();
    const seen = (await (await app.request(address(app.userId))).json()) as UserAccess;
    expect(seen.can.map(({ id }) => id)).toEqual(await account(app, {}));
    await holdOnly(app, []);
    expect((await app.request(address(app.userId))).status).toBe(403);
  });
});
