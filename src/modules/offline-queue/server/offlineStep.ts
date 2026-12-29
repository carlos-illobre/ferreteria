// One entry on its way (takeEntry): what arrived, its key and what it says.
import type { Operation, SealedEntry } from "../shared/types";
import type { OfflineSetup } from "./offlineSetup";
import type { OfflineQueueTables } from "./tables";

export interface Arrival {
  entry: SealedEntry;
  userId: string;
  now: Date;
  // Whoever sends it may take out of the device what will never go in: they are told of another person's.
  mayTakeOut?: boolean;
}

export interface OfflineStep<DB extends OfflineQueueTables> extends Arrival {
  setup: OfflineSetup<DB>;
  key: OfflineQueueTables["offline_key"];
  // The SHA-256 of what arrived.
  print: string;
  // null: it opened, and it is no operation.
  operation: Operation | null;
}
