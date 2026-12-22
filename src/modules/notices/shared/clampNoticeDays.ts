// The days in use (ADR-0047 §9, ADR-0056 §3): the stored value within the bounds, or the initial one when nothing
// is stored.
import type { NoticeDayBounds } from "./types";

export const clampNoticeDays = (
  stored: number | undefined,
  { initial, min, max }: NoticeDayBounds,
): number => (stored === undefined ? initial : Math.min(max, Math.max(min, stored)));
