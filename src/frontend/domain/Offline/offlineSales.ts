// CU-25 RF-SC-07 RF-SC-08 RF-SC-13 RF-SC-17 (ADR-0060 §1, §4): the sales this device keeps before saying «Cobrado», and how they go
// to the server: one way for all of them, with internet and without it.
import type { InferOutput } from "valibot";
import { holdMaxMs } from "@modules/offline-queue/client/keptEntries";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import type { offlineSaleSchema } from "@shared/sell/offlineSaleSchema";
import { offlineKit } from "./offlineKit";
import { offlineRequests } from "./offlineRequests";
import { offlineSwitch } from "./offlineSwitch";
import { serverContact } from "./serverContact";

export type OfflineSale = Omit<InferOutput<typeof offlineSaleSchema>, "isOffline">;

// Writing takes milliseconds: past this, the person is told it was not kept.
const writeMs = 4000;

const no = (): false => false;
const nothing = (): void => undefined;
const isBuilt = (): boolean => import.meta.env.VITE_OFFLINE === "1";

const undo = async (id: string): Promise<boolean> => (await offlineKit()).queue.undo(id);

// Said that it was not kept, one that gets written later is undone: the person wrote it on paper.
const written = async (id: string, writing: Promise<void>): Promise<boolean> => {
  const tooLong = new Promise<false>((resolve) => setTimeout(() => resolve(false), writeMs));
  const isIn = await Promise.race([writing.then(() => true, no), tooLong]);
  if (!isIn) void writing.then(() => undo(id)).catch(nothing);
  return isIn;
};

const operationOf = (id: string, sale: OfflineSale) => {
  const doneAt = serverContact.now();
  serverContact.mark();
  return { id, kind: "sale", version: 1, doneAt, data: { ...sale, isOffline: serverContact.isCut.peek() } };
};

// Closes the earlier sign-ins with nothing left here (ADR-0060 §3).
const closeFinished = async (): Promise<void> => {
  const { finished } = await offlineKit();
  const ids = await finished.list();
  if (ids.length === 0) return;
  await offlineRequests.close(ids);
  await finished.forget(ids);
};

// Everything that waits, in its order; nothing while nobody is in or the server does not answer. It never fails: what did not
// go waits for the next time.
const send = async (): Promise<void> => {
  if (!isBuilt() || whoIsIn.peek() === null) return;
  const { isCut } = await (await offlineKit()).send();
  if (!isCut) await closeFinished();
};

export const offlineSales = {
  // Whether a sale can be kept here: decided once for each sale, before anything, so it never goes two ways. Without this
  // sign-in's key (it has just come in, or the server gave none) it is charged as always.
  isReady: async (): Promise<boolean> =>
    offlineSwitch.isOn() &&
    (await offlineKit()
      .then(({ keeper }) => keeper.read())
      .catch(() => null)) !== null,
  // Whether it is on the disk; false: nothing was kept.
  add: async (id: string, sale: OfflineSale): Promise<boolean> => {
    const operation = operationOf(id, sale);
    return written(
      id,
      offlineKit().then(({ queue }) => queue.add(operation, holdMaxMs)),
    );
  },
  // false: it may have gone.
  undo: (id: string): Promise<boolean> => undo(id).catch(no),
  // Its «Deshacer» is over.
  finish: async (id: string): Promise<void> => {
    await offlineKit()
      .then(({ queue }) => queue.release(id))
      .then(send)
      .catch(nothing);
  },
  send: (): Promise<void> => send().catch(nothing),
  // A page that opens for whoever is in: nothing of before can be undone on it, and everything goes.
  start: async (): Promise<void> => {
    if (!isBuilt()) return;
    await offlineKit()
      .then(({ queue }) => queue.release())
      .catch(nothing);
    await send().catch(nothing);
  },
  // The sales of this sign-in that wait.
  waiting: async (): Promise<OfflineSale[]> => {
    if (!isBuilt()) return [];
    const mine = await offlineKit().then(
      ({ queue }) => queue.waiting(),
      () => ({ mine: [] }),
    );
    return mine.mine.map(({ data }) => data as OfflineSale);
  },
};
