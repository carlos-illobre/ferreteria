// The head of the audit's chain as a snapshot has it (RF-AU-13, ADR-0050 §6 and §12), for the copy's .json: comparing
// an old copy's with today's record shows whether someone made the chain again backwards. Read from the snapshot, not
// from the database in use, which may have gone on.
import { openDatabase } from "@backend/db/dialect";

export interface AuditHead {
  seq: number;
  hash: string;
}

export const auditHeadOf = async (file: string): Promise<AuditHead> => {
  const snapshot = openDatabase(file);
  try {
    return await snapshot.selectFrom("audit_head").select(["seq", "hash"]).executeTakeFirstOrThrow();
  } finally {
    await snapshot.destroy();
  }
};
