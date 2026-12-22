// Tests only (ADR-0046): the event channel as a device sees it (ADR-0030): another signed-in device of the test's
// user or of someone else, its channel open on GET /api/events, and an event as the channel writes it.
import { hashToken } from "@modules/signin/server/hashToken";
import { newId } from "./newId";
import { sessionCookie } from "@modules/signin/server/cookies";
import type { TestApp } from "./testApp";

export interface Channel {
  next: () => Promise<string>;
  // The server ended the channel.
  ended: () => Promise<true>;
  close: () => Promise<void>;
}

// Another session (another device of the user, or another user's): the headers that send its cookie.
export const addSession = async (
  app: TestApp,
  device: "phone" | "computer",
  userId = app.userId,
): Promise<Record<string, string>> => {
  const token = newId(new Date());
  const until = "2026-12-17T02:59:59.999Z";
  await app.db
    .insertInto("session")
    .values({
      ...{ token_hash: hashToken(token), user_id: userId, device, expires_at: until, unlocked_until: until },
      created_at: "2026-12-16T15:00:00.000Z",
      ...{ ref: token, confirmed_until: null, confirmed_with: null },
    })
    .execute();
  return { Cookie: `${sessionCookie}=${token}` };
};

// The channel of the test's own session (the computer), or of the session whose cookie `headers` send.
export const openChannel = async (
  app: Pick<TestApp, "request">,
  headers: Record<string, string> = {},
): Promise<Channel> => {
  const response = await app.request("/api/events", { headers });
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  // What the channel still had to say is skipped.
  const ended = async (): Promise<true> => {
    while (!(await reader.read()).done);
    return true;
  };
  return {
    next: async () => decoder.decode((await reader.read()).value),
    ended,
    close: () => reader.cancel(),
  };
};

export const eventText = (name: string, data: unknown): string =>
  `data: ${JSON.stringify({ name, data })}\n\n`;
