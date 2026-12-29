// Tests only (ADR-0046): a device that kept something without internet (ADR-0060 §2 to §4): it asks for its key, seals an
// operation as the browser does and sends it.
import { sealRaw } from "@modules/offline-queue/server/sealRawFixtures";
import type { DeviceKey, Operation, QueueAnswer, SealedEntry } from "@modules/offline-queue/shared/types";
import { postJson } from "./postJson";
import type { TestApp } from "./testApp";

export interface OfflineDevice {
  key: DeviceKey;
  // Sealed in the next place.
  seal: (operation: Partial<Operation>) => SealedEntry;
  send: (entry: SealedEntry, headers?: Record<string, string>) => Promise<QueueAnswer>;
}

export const operationId = "019413f0-0000-7000-8000-000000000001";

export const offlineDevice = async (app: TestApp): Promise<OfflineDevice> => {
  const key = (await (await app.request("/api/offline/key")).json()) as DeviceKey;
  let position = 0;
  const seal = (operation: Partial<Operation>): SealedEntry => {
    position += 1;
    const time = operation.doneAt?.time ?? "2026-12-16T15:00:00.000Z";
    const whole = {
      ...{ id: operationId, kind: "sale", version: 1, doneAt: { time, isSure: true, clock: time }, data: {} },
      ...operation,
    };
    return sealRaw(key.secret, { keyId: key.id, position }, JSON.stringify(whole));
  };
  return {
    key,
    seal,
    send: async (entry, headers = {}) => {
      const response = await app.request("/api/offline/send", postJson(entry, headers));
      if (!response.ok) throw new Error(`The sending answered ${response.status}.`);
      return (await response.json()) as QueueAnswer;
    },
  };
};
