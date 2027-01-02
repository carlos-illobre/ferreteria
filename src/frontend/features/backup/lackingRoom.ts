// RF-CF-32: the Google Drives where the copies would not fit, now or in a year: what each has free, more what the copies and the files there already
// take, which the estimate counts too. One that does not say what is free is not told.
import type { SpaceEstimate } from "@shared/backup/estimateSpace";
import type { BackupDriveShown } from "@shared/backup/types";

export interface LackingRoom {
  slot: number;
  room: number;
  when: "today" | "inAYear";
}

export const lackingRoom = (
  drives: readonly BackupDriveShown[],
  estimate: Pick<SpaceEstimate, "today" | "inAYear">,
): LackingRoom[] =>
  drives.flatMap(({ slot, freeBytes, bytes, filesBytes }) => {
    if (freeBytes === null) return [];
    const room = freeBytes + bytes + filesBytes;
    if (estimate.inAYear <= room) return [];
    return [{ slot, room, when: estimate.today > room ? ("today" as const) : ("inAYear" as const) }];
  });
