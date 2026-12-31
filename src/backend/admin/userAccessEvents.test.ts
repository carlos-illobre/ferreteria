// «Qué puede hacer» follows what changes (CU-19 RF-US-38, RF-US-24, ADR-0047 §4): the open screens of whoever may look hear every
// change of what somebody can do, and nobody else hears it.
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "@backend/app/events";
import { addSession, eventText, openChannel } from "@backend/app/eventsFixtures";
import { postJson } from "@backend/app/postJson";
import { addPerson } from "@backend/app/roleFixtures";
import { testApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

const { counter } = commonIds.roles;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the screens that are looking", () => {
  const changed = eventText("userAccessChanged", {});

  it("RF-US-38 RF-US-24: hear every change of a person's roles, of a role somebody has and of who may sign in", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other" });
    const told = vi.spyOn(events, "sendAll");
    const count = async (path: string, body: unknown): Promise<number> => {
      told.mockClear();
      expect((await app.request(path, postJson(body))).status).toBe(200);
      return told.mock.calls.filter(([name]) => name === "userAccessChanged").length;
    };
    const draft = { id: null, version: 0, name: "Turno", description: "", permissions: ["sell.charge"] };
    expect(await count("/api/roles/save", draft)).toBe(0);
    const { id } = await app.db
      .selectFrom("role")
      .select("id")
      .where("name", "=", "Turno")
      .executeTakeFirstOrThrow();
    expect(await count("/api/admin/giveRole", { email, roleId: id })).toBe(1);
    expect(await count("/api/admin/giveRole", { email, roleId: id })).toBe(0);
    expect(await count("/api/roles/save", { ...draft, id, version: 1, name: "Noche" })).toBe(1);
    expect(await count("/api/admin/takeRole", { email, roleId: id })).toBe(1);
    await app.request("/api/admin/giveRole", postJson({ email, roleId: id }));
    expect(await count("/api/roles/delete", { id, version: 2, people: 1, holders: [email] })).toBe(1);
    expect(await count("/api/admin/removeUser", { email })).toBe(1);
    expect(await count("/api/admin/removeUser", { email: "nadie@ejemplo.com" })).toBe(0);
    expect(await count("/api/admin/addUser", { email })).toBe(1);
  });

  it("RF-US-38 ADR-0047 §4: it reaches only whoever may look, and says nothing of whom", async () => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other", roles: ["admin"] });
    const mine = await openChannel(app);
    const theirs = await openChannel(app, await addSession(app, "computer", "other"));
    await Promise.all([mine.next(), theirs.next()]);
    await app.request("/api/admin/giveRole", postJson({ email, roleId: counter }));
    expect(await mine.next()).toBe(changed);
    expect(await theirs.next()).toBe(eventText("permissionsChanged", {}));
    await events.send("other", "presence", { isPhoneConnected: false, isComputerConnected: true });
    expect(await theirs.next()).toContain("presence");
    await Promise.all([mine.close(), theirs.close()]);
  });
});
