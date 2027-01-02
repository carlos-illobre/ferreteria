// RF-CF-32: where the copies would not fit, counting what the ones already there take.
import { expect, it } from "vitest";
import { backupMockData } from "./mocks/backupMockData";
import { lackingRoom } from "./lackingRoom";

const drive = (slot: number, freeBytes: number | null) => ({
  ...(backupMockData.several().drives[0] as ReturnType<typeof backupMockData.several>["drives"][0]),
  ...{ slot, freeBytes, bytes: 100 },
});

it("RF-CF-32: each Drive by itself: it fits, not in a year, not now, or it does not say", () => {
  const drives = [drive(1, 900), drive(2, 200), drive(3, 0), drive(4, null)];
  expect(lackingRoom(drives, { today: 250, inAYear: 400 })).toEqual([
    { slot: 2, room: 300, when: "inAYear" },
    { slot: 3, room: 100, when: "today" },
  ]);
});
