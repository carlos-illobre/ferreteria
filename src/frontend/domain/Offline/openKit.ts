// The part of the offline-queue module that the first load leaves out (ADR-0060 §9): this device's database, the key of who is
// in, the copy to open with, what waits for the server with how it goes, and what the screens say of it.
import { createCopy, type Copy } from "@modules/offline-queue/client/createCopy";
import { createQueue, type Queue } from "@modules/offline-queue/client/createQueue";
import { createSender, type Sent } from "@modules/offline-queue/client/createSender";
import { createFinishedKeys, type FinishedKeys } from "@modules/offline-queue/client/finishedKeys";
import { createKeyKeeper, type KeyKeeper } from "@modules/offline-queue/client/keyKeeper";
import { openQueueDb } from "@modules/offline-queue/client/queueDb";
import { shopTime } from "@shared/shopHours/shopTime";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { offlineDbName, offlineKeyValue } from "./offlineNames";
import { keptHere, type KeptHere } from "./keptHere";
import { lastKeptDay } from "./lastKeptDay";
import { offlineNews } from "./offlineNews";
import { offlineRequests } from "./offlineRequests";

export interface OfflineKit {
  keeper: KeyKeeper;
  copy: Copy;
  queue: Queue;
  send: () => Promise<Sent>;
  finished: FinishedKeys;
  // What the screens say of it: what waits, asked again; that something waits since before; and nothing, once the person left.
  seen: { refresh: () => Promise<KeptHere>; owe: (isInCut?: boolean) => void; forget: () => void };
  // The day something was kept, by its instant.
  noteDay: (at: string) => void;
}

// A round that was on its way when whoever was in left is not told to whoever comes next.
let leavings = 0;

const seen: OfflineKit["seen"] = {
  refresh: keptHere.refresh,
  owe: offlineNews.owe,
  forget: () => {
    leavings += 1;
    keptHere.forget();
    offlineNews.forget();
  },
};

// However many asked for it, a round is told once (offlineNews).
const told = (send: () => Promise<Sent>) => async (): Promise<Sent> => {
  const who = leavings;
  const sent = await send();
  await keptHere.refresh();
  if (who === leavings) offlineNews.heard(sent);
  return sent;
};

// RF-SC-14: «Mandando 2 de 3 ventas…».
const counted = (queue: Queue): Pick<Parameters<typeof createSender>[0], "queue" | "post"> => {
  let [at, of] = [0, 0];
  return {
    queue: {
      ...queue,
      toSend: async () => {
        const entries = await queue.toSend();
        [at, of] = [0, entries.length];
        return entries;
      },
    },
    post: (entry) => {
      at += 1;
      offlineNews.goes(at, of);
      return offlineRequests.send(entry);
    },
  };
};

export const openKit = async (): Promise<OfflineKit> => {
  const db = await openQueueDb(offlineDbName);
  const keeper = createKeyKeeper(db, {
    read: () => sessionValue.read(offlineKeyValue),
    write: (value) => sessionValue.write(offlineKeyValue, value),
  });
  const queue = createQueue({ db, key: keeper.read, now: () => Date.now() });
  return {
    ...{ keeper, queue, copy: createCopy(db, keeper.read), finished: createFinishedKeys(db, keeper.read) },
    send: told(createSender({ ...counted(queue), turn: `${import.meta.env.BASE_URL}|${offlineDbName}` })),
    seen,
    noteDay: (at) => lastKeptDay.write(shopTime.dayOf(new Date(at))),
  };
};
