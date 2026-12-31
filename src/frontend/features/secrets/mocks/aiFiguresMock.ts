// Invented figures of the reading of photos (RF-CF-29) for the mock backend: a month with cuts at the busy hours, and one
// with too few attempts to judge.
import type { AiFigures } from "@shared/reading/aiFigures";

export const aiFiguresMock = {
  many: {
    week: {
      ...{ attempts: 61, failed: 9, photos: 52, unread: 1, retried: 4, saved: 48, corrected: 7 },
      failures: [
        { outcome: "saturated", count: 7 },
        { outcome: "timeout", count: 2 },
      ],
    },
    month: {
      ...{ attempts: 243, failed: 28, photos: 215, unread: 3, retried: 11, saved: 204, corrected: 31 },
      failures: [
        { outcome: "saturated", count: 19 },
        { outcome: "timeout", count: 5 },
        { outcome: "unreadable", count: 3 },
        { outcome: "error", count: 1 },
      ],
    },
    hours: [
      { hour: 9, attempts: 38, failed: 1 },
      { hour: 10, attempts: 52, failed: 3 },
      { hour: 11, attempts: 47, failed: 9 },
      { hour: 12, attempts: 21, failed: 6 },
      { hour: 13, attempts: 0, failed: 0 },
      { hour: 14, attempts: 25, failed: 4 },
      { hour: 15, attempts: 33, failed: 4 },
      { hour: 16, attempts: 27, failed: 1 },
    ],
  },
  few: {
    week: {
      ...{ attempts: 6, failed: 1, photos: 5, unread: 0, retried: 1, saved: 5, corrected: 1 },
      failures: [{ outcome: "saturated", count: 1 }],
    },
    month: {
      ...{ attempts: 6, failed: 1, photos: 5, unread: 0, retried: 1, saved: 5, corrected: 1 },
      failures: [{ outcome: "saturated", count: 1 }],
    },
    hours: [
      { hour: 10, attempts: 4, failed: 1 },
      { hour: 11, attempts: 2, failed: 0 },
    ],
  },
} satisfies Record<string, AiFigures>;
