// How many days a notice shows (ADR-0047 §9, ADR-0056 §2): 7 at first, between 1 and 60. The host stores its own
// setting and bounds it with clampNoticeDays.
import type { NoticeDayBounds } from "./types";

export const noticeDayBounds = { initial: 7, min: 1, max: 60 } as const satisfies NoticeDayBounds;
