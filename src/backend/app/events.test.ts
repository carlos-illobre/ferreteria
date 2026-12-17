// The event channel (ADR-0030; RF-US-06, CU-06): what one device sends reaches the open screens of the same
// user and nobody else's; a phone with the channel open is «celular conectado»; a quiet channel is kept alive.
import { afterEach, describe, expect, it, vi } from "vitest";
import { events } from "./events";
import { hashToken } from "./hashToken";
import { newId } from "./newId";
import { sessionCookie } from "./sessionCookie";
import { testApp, type TestApp } from "./testApp";

type Device = "phone" | "computer";

// Another session (another device of the user, or another user) and its cookie.
const addSession = async (test: TestApp, device: Device, userId = test.userId): Promise<RequestInit> => {
  const token = newId(new Date());
  const now = "2026-12-16T15:00:00.000Z";
  const until = "2026-12-17T02:59:59.999Z";
  await test.db
    .insertInto("session")
    .values({
      token_hash: hashToken(token),
      user_id: userId,
      device,
      expires_at: until,
      unlocked_until: until,
      created_at: now,
    })
    .execute();
  return { headers: { Cookie: `${sessionCookie}=${token}` } };
};

const addUser = async (test: TestApp): Promise<string> => {
  const id = newId(new Date());
  await test.db
    .insertInto("authorized_user")
    .values({ id, email: "other@example.com", created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
  return id;
};

interface Channel {
  next: () => Promise<string>;
  close: () => Promise<void>;
}

const open = async (test: TestApp, init: RequestInit = {}): Promise<Channel> => {
  const response = await test.request("/api/events", init);
  expect(response.headers.get("Content-Type")).toBe("text/event-stream");
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  return {
    next: async () => decoder.decode((await reader.read()).value),
    close: () => reader.cancel(),
  };
};

const event = (name: string, data: unknown): string => `data: ${JSON.stringify({ name, data })}\n\n`;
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

  it("ADR-0029 §3: «el catálogo cambió» reaches the open screens of every user", async () => {
    const test = await testApp();
    const computer = await open(test);
    const other = await open(test, await addSession(test, "computer", await addUser(test)));
    expect([await computer.next(), await other.next()]).toEqual([presence(false), presence(false)]);
    events.sendAll("catalogChanged", { version: 7 });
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

  it("ADR-0043 §4: the channel does not open without session", async () => {
    const test = await testApp();
    expect((await test.request("/api/events", { headers: { Cookie: "" } })).status).toBe(401);
  });
});
