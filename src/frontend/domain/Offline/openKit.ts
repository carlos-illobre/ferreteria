// The part of the offline-queue module that the first load leaves out (ADR-0060 §9): this device's database, the key of who is
// in, the copy to open with, and what waits for the server with how it goes.
import { createCopy, type Copy } from "@modules/offline-queue/client/createCopy";
import { createQueue, type Queue } from "@modules/offline-queue/client/createQueue";
import { createSender, type Sent } from "@modules/offline-queue/client/createSender";
import { createFinishedKeys, type FinishedKeys } from "@modules/offline-queue/client/finishedKeys";
import { createKeyKeeper, type KeyKeeper } from "@modules/offline-queue/client/keyKeeper";
import { openQueueDb } from "@modules/offline-queue/client/queueDb";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { offlineDbName, offlineKeyValue } from "./offlineNames";
import { offlineRequests } from "./offlineRequests";

export interface OfflineKit {
  keeper: KeyKeeper;
  copy: Copy;
  queue: Queue;
  send: () => Promise<Sent>;
  finished: FinishedKeys;
}

export const openKit = async (): Promise<OfflineKit> => {
  const db = await openQueueDb(offlineDbName);
  const keeper = createKeyKeeper(db, {
    read: () => sessionValue.read(offlineKeyValue),
    write: (value) => sessionValue.write(offlineKeyValue, value),
  });
  const queue = createQueue({ db, key: keeper.read, now: () => Date.now() });
  return {
    ...{ keeper, queue, copy: createCopy(db, keeper.read), finished: createFinishedKeys(db, keeper.read) },
    send: createSender({
      queue,
      post: offlineRequests.send,
      turn: `${import.meta.env.BASE_URL}|${offlineDbName}`,
    }),
  };
};
