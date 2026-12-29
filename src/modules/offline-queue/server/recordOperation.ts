// ADR-0060 §5: records an operation of a kind the host has, unless a person has to decide: then every reason that is not
// accepted yet, together with those that were. Used when it arrives and when someone decides.
import type { Operation } from "../shared/types";
import { ForReview } from "./forReview";
import type { Arrived, OfflineKind, OfflineSetup, OfflineTrx } from "./offlineSetup";
import { ownReasons } from "./ownReasons";
import type { OfflineQueueTables } from "./tables";

interface Recording<DB extends OfflineQueueTables> {
  setup: OfflineSetup<DB>;
  arrived: Arrived;
  // Why the module itself would stop it.
  own: string[];
  accepted: string[];
}

const kindOf = <DB extends OfflineQueueTables>(
  { kinds }: OfflineSetup<DB>,
  { kind, version }: Pick<Operation, "kind" | "version">,
): OfflineKind<DB> => {
  const found = Object.hasOwn(kinds, kind) ? kinds[kind] : undefined;
  if (!found?.versions.includes(version)) throw new ForReview([ownReasons.unknownKind]);
  return found;
};

export const recordOperation = async <DB extends OfflineQueueTables>(
  trx: OfflineTrx<DB>,
  { setup, arrived, own, accepted }: Recording<DB>,
): Promise<unknown> => {
  const kind = kindOf(setup, arrived);
  const reasons = [...own, ...((await kind.reasons?.(trx, arrived)) ?? [])];
  if (reasons.some((reason) => !accepted.includes(reason)))
    throw new ForReview([...new Set([...accepted, ...reasons])]);
  return kind.record(trx, arrived);
};
