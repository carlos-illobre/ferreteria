// The part of the offline-queue module that the first load leaves out (ADR-0060 §9): this device's database, the key of who is
// in and the copy to open with.
import { createCopy, type Copy } from "@modules/offline-queue/client/createCopy";
import { createKeyKeeper, type KeyKeeper } from "@modules/offline-queue/client/keyKeeper";
import { openQueueDb } from "@modules/offline-queue/client/queueDb";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { offlineDbName, offlineKeyValue } from "./offlineNames";

export interface OfflineKit {
  keeper: KeyKeeper;
  copy: Copy;
}

export const openKit = async (): Promise<OfflineKit> => {
  const db = await openQueueDb(offlineDbName);
  const keeper = createKeyKeeper(db, {
    read: () => sessionValue.read(offlineKeyValue),
    write: (value) => sessionValue.write(offlineKeyValue, value),
  });
  return { keeper, copy: createCopy(db, keeper.read) };
};
