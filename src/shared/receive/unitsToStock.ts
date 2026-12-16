// The units a receiving adds to the stock (CU-13, RF-IN-09).
import type { ReceivedLine } from "./types";

// The units the stock gains (RF-IN-09: a box of 10 adds 10 units).
export const unitsToStock = (lines: ReceivedLine[]): number =>
  lines.reduce((sum, { quantity, unitsPerPack }) => sum + quantity * unitsPerPack, 0);
