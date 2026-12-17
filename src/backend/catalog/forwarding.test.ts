// What reaches the open screens through the event channel (ADR-0030 §2, ADR-0029 §3): the phone's scan and the
// computer's ask for it only the same user's screens (RF-US-06); «el catálogo cambió» every one after an edit.
import { describe, expect, it } from "vitest";
import { hashToken } from "@backend/app/hashToken";
import { sessionCookie } from "@backend/app/sessionCookie";
import type { TestApp } from "@backend/app/testApp";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { ids } from "./catalogFixtures";

interface Channel {
  next: () => Promise<string>;
  close: () => Promise<void>;
}

// A signed-in device of `userId`: another device of the test's user, or someone else's.
const deviceOf = async (
  { db }: TestApp,
  userId: string,
  device: "phone" | "computer",
): Promise<Record<string, string>> => {
  const token = `token-${userId}-${device}`;
  const until = "2026-12-17T02:59:59.999Z";
  await db
    .insertInto("session")
    .values({
      token_hash: hashToken(token),
      user_id: userId,
      device,
      expires_at: until,
      unlocked_until: until,
      created_at: until,
    })
    .execute();
  return { Cookie: `${sessionCookie}=${token}` };
};

const open = async ({ request }: TestApp, headers: Record<string, string> = {}): Promise<Channel> => {
  const reader = ((await request("/api/events", { headers })).body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  return { next: async () => decoder.decode((await reader.read()).value), close: () => reader.cancel() };
};

const event = (name: string, data: unknown): string => `data: ${JSON.stringify({ name, data })}\n\n`;

describe("the phone's scan (RF-US-06, ADR-0030 §2)", () => {
  it("RF-US-06: the code the phone read reaches the same user's computer, and nobody else's", async () => {
    const app = await seededApp();
    const computer = await open(app);
    const stranger = await open(app, await deviceOf(app, "00000000-0000-7000-8000-000000000002", "computer"));
    await Promise.all([computer.next(), stranger.next()]);
    const phone = await deviceOf(app, app.userId, "phone");
    const sent = await app.request("/api/catalog/scan", postJson({ code: "7798456777991" }, phone));
    expect(await sent.json()).toEqual({ code: "7798456777991" });
    expect(await computer.next()).toBe(event("scan", { code: "7798456777991" }));
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: null }));
    expect(await stranger.next()).toBe(event("catalogChanged", { version: 2 }));
    await Promise.all([computer.close(), stranger.close()]);
  });

  it("RF-US-06: a scan without code answers 400", async () => {
    const app = await seededApp();
    expect((await app.request("/api/catalog/scan", postJson({ code: "" }))).status).toBe(400);
  });

  it("RF-US-06: the computer's ask opens and closes the same user's phone camera, and nobody else's", async () => {
    const app = await seededApp();
    const phone = await open(app, await deviceOf(app, app.userId, "phone"));
    const stranger = await open(app, await deviceOf(app, "00000000-0000-7000-8000-000000000002", "phone"));
    await Promise.all([phone.next(), stranger.next()]);
    const asked = await app.request("/api/catalog/phoneScan", postJson({ isOpen: true }));
    expect(await asked.json()).toEqual({ isOpen: true });
    expect(await phone.next()).toBe(event("phoneScan", { isOpen: true }));
    await app.request("/api/catalog/phoneScan", postJson({ isOpen: false }));
    expect(await phone.next()).toBe(event("phoneScan", { isOpen: false }));
    await app.request("/api/catalog/barcode", postJson({ productId: ids.wrench, barcode: null }));
    expect(await stranger.next()).toBe(event("catalogChanged", { version: 2 }));
    await Promise.all([phone.close(), stranger.close()]);
  });

  it("RF-US-06: an ask without whether the camera opens answers 400", async () => {
    const app = await seededApp();
    expect((await app.request("/api/catalog/phoneScan", postJson({ isOpen: "yes" }))).status).toBe(400);
  });
});
