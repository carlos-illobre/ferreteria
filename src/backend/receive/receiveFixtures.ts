// Tests only (ADR-0046): the server with the common invented data and Recepción's own (db/seed/receive: the supplier
// the invented reader reads, its two products and its late order P-0038), and how the tests read a photo, save a
// receiving and list the screen.
import { readdirSync } from "node:fs";
import { hashToken } from "@backend/app/hashToken";
import { postJson } from "@backend/app/postJson";
import { seededApp, seededAt } from "@backend/app/seededApp";
import { sessionCookie } from "@backend/app/sessionCookie";
import type { TestApp } from "@backend/app/testApp";
import { receiveIds, seed } from "@backend/db/seed/receive";
import { webpPhoto } from "@backend/reading/testReading";
import type { PhotoReading } from "@shared/reading/types";
import type { DeliveryNote, ReceiveData, SaveReceiving } from "@shared/receive/types";

export { receiveIds };

export interface ReceiveApp extends TestApp {
  screen: () => Promise<ReceiveData>;
  read: (photo?: Uint8Array) => Promise<Response>;
  readNote: () => Promise<PhotoReading<DeliveryNote>>;
  save: (body: unknown, key?: string) => Promise<Response>;
  files: () => string[];
}

export const receiveApp = async (): Promise<ReceiveApp> => {
  const app = await seededApp();
  await seed(app.db, new Date(seededAt));
  // The day's tasks already ran (ADR-0037): the order's «Pedido atrasado» opens only where a test says so.
  await app.db.insertInto("daily_run").values({ day: "2026-12-16", started_at: seededAt }).execute();
  const read = (photo = webpPhoto(3)): Promise<Response> =>
    app.request("/api/receive/read", {
      method: "POST",
      body: photo,
      headers: { "Content-Type": "image/webp" },
    });
  return {
    ...app,
    screen: async () => (await app.request("/api/receive/receive")).json() as Promise<ReceiveData>,
    read,
    readNote: async () => (await read()).json() as Promise<PhotoReading<DeliveryNote>>,
    save: (body, key) =>
      app.request("/api/receive/save", postJson(body, key ? { "Idempotency-Key": key } : {})),
    files: () => readdirSync(app.filesDir),
  };
};

// What the screen sends for the invented delivery note as read, with nothing corrected.
export const confirmed = (note: DeliveryNote, readingId: string | null = null): SaveReceiving => ({
  supplier: note.supplier,
  number: note.number,
  date: note.date,
  lines: note.lines.map(({ productId, readText, provisionalName, quantity, price }) => ({
    ...{ productId, readText, provisionalName, quantity, price },
  })),
  invoice: note.invoice,
  reading: readingId === null ? null : { readingId, isCorrected: false },
});

export interface Channel {
  next: () => Promise<string>;
  close: () => Promise<void>;
}

// The event channel of a signed-in device of the test's user (ADR-0030): the computer's, or `device`'s.
export const openChannel = async (
  app: TestApp,
  device: "computer" | "phone" = "computer",
): Promise<Channel> => {
  const token = `token-${device}`;
  if (device === "phone")
    await app.db
      .insertInto("session")
      .values({
        ...{ token_hash: hashToken(token), user_id: app.userId, device },
        ...{
          expires_at: "2026-12-17T02:59:59.999Z",
          unlocked_until: "2026-12-17T02:59:59.999Z",
          created_at: seededAt,
        },
      })
      .execute();
  const headers = device === "phone" ? { Cookie: `${sessionCookie}=${token}` } : {};
  const response = await app.request("/api/events", { headers });
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  return { next: async () => decoder.decode((await reader.read()).value), close: () => reader.cancel() };
};

export const event = (name: string, data: unknown): string => `data: ${JSON.stringify({ name, data })}\n\n`;
