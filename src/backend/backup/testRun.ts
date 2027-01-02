// What one restore test needs while it runs (ADR-0048 §10), and a copy that did not pass it.
import type { Migration } from "kysely/migration";
import type { CopyCheckFailure } from "./checkCopy";
import type { CopyContext } from "./copyRun";
import type { CopyTarget } from "./copyTarget";
import type { TestedCopy } from "./testedCopies";

export interface TestRun extends CopyContext {
  target: CopyTarget;
  runId: string;
  startedAt: Date;
  // data/restore-test/: each downloaded copy while it is checked.
  work: string;
  migrations: Record<string, Migration>;
  // RF-CF-32: a copy whose files were not looked at, since some are still to be sent.
  unchecked: { isAny: boolean };
}

export interface FailedCopy {
  copy: TestedCopy;
  // The Drive it was downloaded from.
  slot: number;
  reason: Exclude<CopyCheckFailure, "otherTarget"> | "testFilesMissing";
  // Of the files that are not there.
  count?: number;
}
