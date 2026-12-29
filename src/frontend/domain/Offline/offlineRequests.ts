// What the device asks the server to be able to go on without it, and what it sends when it is back (ADR-0060 §2 to §4).
import { http } from "@lib/http/http";
import { HttpError } from "@lib/http/HttpError";
import type { DeviceKey, QueueAnswer, SealedEntry } from "@modules/offline-queue/shared/types";
import type { DiscardWhy } from "@shared/offline/types";
import type { SellScreenData } from "@shared/sell/types";
import { serverContact } from "./serverContact";

// One that never answers would keep every tab waiting for its turn.
const sendMs = 15_000;

// The server failed with this one, or cannot take it: any other failure says nothing of it (no answer, no session, too many,
// another version), and it waits.
const isItsOwn = (error: unknown): boolean =>
  !(error instanceof HttpError) || [400, 413, 500].includes(error.status);

// It counts as a cut: the next answer of the server, whatever was asked, sends what waits.
const orNoAnswer = <T>(asked: Promise<T>): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const silence = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      serverContact.onSilence();
      resolve(null);
    }, sendMs);
  });
  return Promise.race([asked, silence]).finally(() => clearTimeout(timer));
};

const post = async ({ keyId, position, iv, sealed }: SealedEntry): Promise<QueueAnswer | null> => {
  try {
    return await http.post<QueueAnswer>("/api/offline/send", { keyId, position, iv, sealed });
  } catch (error) {
    if (isItsOwn(error)) throw error;
    return null;
  }
};

export const offlineRequests = {
  key: (): Promise<DeviceKey> => http.get("/api/offline/key"),
  sell: (): Promise<SellScreenData> => http.get("/api/sell/sell"),
  // Each try with its own Idempotency-Key: what makes it one is its place, not a memory of 24 hours.
  send: (entry: SealedEntry): Promise<QueueAnswer | null> => orNoAnswer(post(entry)),
  // RF-SC-25, RF-SC-36: it stays in Actividad who took them out, before they go.
  discard: async (count: number, why: DiscardWhy): Promise<void> => {
    await http.post("/api/offline/discard", { count, why });
  },
  close: async (keyIds: string[]): Promise<void> => {
    await http.post("/api/offline/close", { keyIds });
  },
};
