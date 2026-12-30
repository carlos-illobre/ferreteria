// CU-25 RF-SC-07 RF-SC-08 RF-SC-13 RF-SC-17 (ADR-0060 §1, §4): the sales this device keeps before saying «Cobrado», and how they go
// to the server: one way for all of them, with internet and without it.
import type { InferOutput } from "valibot";
import { holdMaxMs } from "@modules/offline-queue/client/holdMaxMs";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import type { DiscardWhy } from "@shared/offline/types";
import type { offlineSaleSchema } from "@shared/sell/offlineSaleSchema";
import { hasOffline } from "./hasOffline";
import type { KeptHere } from "./keptHere";
import { offlineKit } from "./offlineKit";
import { offlineRequests } from "./offlineRequests";
import { offlineSwitch } from "./offlineSwitch";
import { serverContact } from "./serverContact";

export type OfflineSale = Omit<InferOutput<typeof offlineSaleSchema>, "isOffline">;

// Writing takes milliseconds: past this, the person is told it was not kept.
const writeMs = 4000;

const no = (): false => false;
const nothing = (): void => undefined;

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
  if (!hasOffline() || whoIsIn.peek() === null) return;
  const { isCut } = await (await offlineKit()).send();
  if (!isCut) await closeFinished();
};

// What waits, asked again for the screens; null: without the device's database nothing was kept.
const refresh = (): Promise<KeptHere | null> =>
  offlineKit()
    .then(({ seen }) => seen.refresh())
    .catch(() => null);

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
    const isIn = await written(
      id,
      offlineKit().then(({ queue }) => queue.add(operation, holdMaxMs)),
    );
    if (isIn) {
      const { noteDay, seen } = await offlineKit();
      noteDay(operation.doneAt.time);
      // The internet may be back before its first try to go: it waited all the same (RF-SC-14).
      if (operation.data.isOffline) seen.owe(true);
    }
    void refresh();
    return isIn;
  },
  // false: it may have gone.
  undo: async (id: string): Promise<boolean> => {
    const isUndone = await undo(id).catch(no);
    void refresh();
    return isUndone;
  },
  // Its «Deshacer» is over. Kept as it is, nobody waits for it to arrive.
  finish: async (id: string): Promise<void> => {
    await offlineKit()
      .then(({ queue }) => queue.release(id))
      .catch(nothing);
    void send().catch(nothing);
  },
  send: (): Promise<void> => send().catch(nothing),
  // A page that opens for whoever is in: nothing of before can be undone on it, and everything goes.
  start: async (): Promise<void> => {
    if (!hasOffline()) return;
    await offlineKit()
      .then(async ({ queue, seen }) => {
        await queue.release();
        const { sales, others } = await seen.refresh();
        if (sales.length + others > 0) seen.owe();
      })
      .catch(nothing);
    await send().catch(nothing);
  },
  // RF-SC-23: «Salir»: what waits goes first, unless there is no internet. What is left; null: nothing.
  settle: async (): Promise<KeptHere | null> => {
    if (!hasOffline()) return null;
    if (!serverContact.isCut.peek()) await send().catch(nothing);
    return refresh();
  },
  // RF-SC-25, RF-SC-36: the person takes out the ones they saw, which will never go in: the server hears it first. It fails without it.
  discard: async (places: IDBValidKey[], why: DiscardWhy): Promise<void> => {
    await offlineRequests.discard(places.length, why);
    await (await offlineKit()).queue.discard(places);
    await refresh();
  },
  // The sales of this sign-in that wait.
  waiting: async (): Promise<OfflineSale[]> => {
    if (!hasOffline()) return [];
    const mine = await offlineKit().then(
      ({ queue }) => queue.waiting(),
      () => ({ mine: [] }),
    );
    return mine.mine.map(({ data }) => data as OfflineSale);
  },
};
