// RF-CF-08, RF-CF-31, ADR-0048 §16: the place a Google account takes among the Drives of the copies: the owner's, the first;
// another SuperAdministrador's, the one it had or one that is free. Or why it takes none.
import type { Kysely } from "kysely";
import { driveSlots } from "@shared/backup/driveSlots";
import type { DriveConnectResult } from "@shared/backup/types";
import type { Database } from "@backend/db/schema";
import { driveUserOf } from "./driveAccount";
import { connectedSlots, driveRows, type DriveRow } from "./drives";

export interface DrivePlace {
  slot: number;
  // null: the owner's.
  userId: string | null;
}
type Placed = DrivePlace | { refused: DriveConnectResult };

interface Asked {
  db: Kysely<Database>;
  filesDir: string;
  ownerEmail: string;
  // The verified one; none: Google did not verify it.
  email: string | undefined;
}

// A place nobody ever had before one whose account may come back to its folder.
const freeSlot = (rows: readonly DriveRow[], taken: readonly number[]): number | undefined => {
  const free = driveSlots.filter((slot) => slot !== 1 && !taken.includes(slot));
  return free.find((slot) => !rows.some((row) => row.slot === slot)) ?? free[0];
};

const otherPlace = (rows: readonly DriveRow[], taken: readonly number[], userId: string): Placed => {
  const own = rows.find((row) => row.userId === userId);
  if (own) return taken.includes(own.slot) ? { refused: "sameAccount" } : { slot: own.slot, userId };
  const slot = freeSlot(rows, taken);
  return slot === undefined ? { refused: "noPlace" } : { slot, userId };
};

export const drivePlace = async ({ db, filesDir, ownerEmail, email }: Asked): Promise<Placed> => {
  const taken = await connectedSlots(filesDir);
  if (email === ownerEmail) return taken.includes(1) ? { refused: "sameAccount" } : { slot: 1, userId: null };
  const userId = email === undefined ? null : await driveUserOf(db, email);
  return userId === null ? { refused: "otherAccount" } : otherPlace(await driveRows(db), taken, userId);
};
