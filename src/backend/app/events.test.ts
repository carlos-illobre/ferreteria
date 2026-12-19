// The event channel (ADR-0030; RF-US-06, CU-06): what one device sends reaches the open screens of the same
// user and nobody else's; a phone with the channel open is «celular conectado»; a quiet channel is kept alive while
// its session lasts: «Salir», quitar un correo and the phone's daily lock close it (ADR-0043 §4); an account taken
// away hears it there (RF-US-31).
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "./events";
import { addSession, eventText as event, openChannel, type Channel } from "./eventsFixtures";
import { newId } from "./newId";
import { holdOnly } from "./permissionFixtures";
import { postJson } from "./postJson";
import { testApp, type TestApp } from "./testApp";

const addUser = async (test: TestApp): Promise<string> => {
  const id = newId(new Date());
  await test.db
    .insertInto("authorized_user")
    .values({ id, email: "other@example.com", created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
  return id;
};

// The channel answers as an event stream.
const open = async (test: TestApp, headers: Record<string, string> = {}): Promise<Channel> => {
  const response = await test.request("/api/events", { headers });
  expect(response.headers.get("Content-Type")).toBe("text/event-stream");
  return openChannel({ request: async () => response });
};

const presence = (isPhoneConnected: boolean, isComputerConnected = true): string =>
  event("presence", { isPhoneConnected, isComputerConnected });

afterEach(() => {
  vi.useRealTimers();
});

describe("events", () => {
  it("ADR-0030 §2, RF-US-06: an event reaches every open device of the same user and nobody else", async () => {
    const test = await testApp();
    const computer = await open(test);
    const phone = await open(test, await addSession(test, "phone"));
    const otherUser = await addUser(test);
    const stranger = await open(test, await addSession(test, "computer", otherUser));
    expect([await computer.next(), await computer.next(), await phone.next()]).toEqual([
      presence(false),
      presence(true),
      presence(true),
    ]);
    expect(await stranger.next()).toBe(presence(false));
    events.send(test.userId, "presence", { isPhoneConnected: true, isComputerConnected: true });
    events.send(otherUser, "presence", { isPhoneConnected: false, isComputerConnected: true });
    expect([await computer.next(), await phone.next()]).toEqual([presence(true), presence(true)]);
    expect(await stranger.next()).toBe(presence(false));
    await Promise.all([computer.close(), phone.close(), stranger.close()]);
  });

  it("ADR-0029 §3: «el catálogo cambió» reaches the open screens of every user who has the catalogue", async () => {
    const test = await testApp();
    const computer = await open(test);
    const otherUser = await addUser(test);
    await holdOnly(test, ["count.save"], otherUser);
    const other = await open(test, await addSession(test, "computer", otherUser));
    expect([await computer.next(), await other.next()]).toEqual([presence(false), presence(false)]);
    await events.sendAll("catalogChanged", { version: 7 });
    const changed = event("catalogChanged", { version: 7 });
    expect([await computer.next(), await other.next()]).toEqual([changed, changed]);
    await Promise.all([computer.close(), other.close()]);
  });

  it("ADR-0030 §3: the computer sees the phone connect and disconnect", async () => {
    const test = await testApp();
    const computer = await open(test);
    expect(await computer.next()).toBe(presence(false));
    const phone = await open(test, await addSession(test, "phone"));
    expect(await computer.next()).toBe(presence(true));
    await phone.close();
    expect(await computer.next()).toBe(presence(false));
    await computer.close();
  });

  it("RF-US-06: the phone sees the computer it works for connect and disconnect", async () => {
    const test = await testApp();
    const phone = await open(test, await addSession(test, "phone"));
    expect(await phone.next()).toBe(presence(true, false));
    const computer = await open(test);
    expect(await phone.next()).toBe(presence(true, true));
    await computer.close();
    expect(await phone.next()).toBe(presence(true, false));
    await phone.close();
  });

  it("ADR-0030 §1: a quiet channel gets a comment every 50 s", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const test = await testApp();
    const computer = await open(test);
    expect(await computer.next()).toBe(presence(false));
    vi.advanceTimersByTime(50_000);
    expect(await computer.next()).toBe(": keep-alive\n\n");
    await computer.close();
  });

  it("ADR-0030 §2: an event for a user with no screen open goes nowhere and the next one still arrives", async () => {
    const test = await testApp();
    events.send(test.userId, "presence", { isPhoneConnected: true, isComputerConnected: true });
    const computer = await open(test);
    expect(await computer.next()).toBe(presence(false));
    await computer.close();
  });

  it("ADR-0043 §4, CU-01: «Salir» closes that device's channel and leaves the others open", async () => {
    const test = await testApp();
    const computer = await open(test);
    const phoneCookie = await addSession(test, "phone");
    const phone = await open(test, phoneCookie);
    expect([await computer.next(), await computer.next(), await phone.next()]).toEqual([
      presence(false),
      presence(true),
      presence(true),
    ]);
    await test.request("/api/login/signOut", postJson({}, phoneCookie));
    expect(await phone.ended()).toBe(true);
    expect(await computer.next()).toBe(presence(false));
    await computer.close();
  });

  it("ADR-0043 §4, CU-01: quitar un correo closes every open channel of that user", async () => {
    const test = await testApp();
    const otherUser = await addUser(test);
    const theirs = await open(test, await addSession(test, "computer", otherUser));
    expect(await theirs.next()).toBe(presence(false));
    await test.request("/api/admin/removeUser", postJson({ email: "other@example.com" }));
    expect(await theirs.ended()).toBe(true);
  });

  it("RF-US-31: the channel of an account taken away opens again only to say so, then ends", async () => {
    const test = await testApp();
    const theirCookie = await addSession(test, "computer", await addUser(test));
    await test.request("/api/admin/removeUser", postJson({ email: "other@example.com" }));
    const theirs = await open(test, theirCookie);
    expect(await theirs.next()).toBe(event("accountRemoved", {}));
    expect(await theirs.ended()).toBe(true);
  });

  it("RF-US-31: a channel whose session expired does not open (401)", async () => {
    const test = await testApp();
    test.setNow("2026-12-23T15:00:00.000Z");
    expect((await test.request("/api/events")).status).toBe(401);
  });

  it("ADR-0043 §4, RF-US-09: at the next keep-alive, a phone locked at 23:59 has its channel closed", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const test = await testApp();
    const phone = await open(test, await addSession(test, "phone"));
    expect(await phone.next()).toBe(presence(true, false));
    test.setNow("2026-12-17T03:00:00.000Z");
    vi.advanceTimersByTime(50_000);
    expect(await phone.ended()).toBe(true);
  });

  it("ADR-0043 §4: the channel does not open without session", async () => {
    const test = await testApp();
    expect((await test.request("/api/events", { headers: { Cookie: "" } })).status).toBe(401);
  });
});
