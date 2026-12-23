// Tests only (ADR-0046): the server with the common invented data and Recepción's own (db/seed/receive: the supplier
// the invented reader reads, its two products and its late order P-0038), and how the tests read a photo, save a
// receiving and list the screen.
import { readdirSync } from "node:fs";
import { postJson } from "@backend/app/postJson";
import { seededApp, seededAt } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { receiveIds, seed } from "@backend/db/seed/receive";
import { webpPhoto } from "@backend/reading/testReading";
import type { PhotoReading } from "@shared/reading/types";
import type { DeliveryNote, ReceiveData, SaveReceiving } from "@shared/receive/types";
import { idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";

export { receiveIds };

// A photo read (the tests read with the invented reader, testReading): it always has its document.
type ReadNote = PhotoReading<DeliveryNote> & { document: DeliveryNote };

export interface ReceiveApp extends TestApp {
  screen: () => Promise<ReceiveData>;
  read: (photo?: Uint8Array) => Promise<Response>;
  readNote: () => Promise<ReadNote>;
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
    readNote: async () => (await read()).json() as Promise<ReadNote>,
    save: (body, key) =>
      app.request("/api/receive/save", postJson(body, key ? { [idempotencyKeyHeader]: key } : {})),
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
