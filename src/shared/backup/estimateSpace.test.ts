// RF-CF-32, ADR-0048 §17: what the copies would take, from real sizes: the retention chosen, the files chosen and how the database grows.
import { describe, expect, it } from "vitest";
import { chosenFileKinds } from "./backupFileKinds";
import { uncopiedAlertHours } from "./backupSettings";
import { backupSettingValues } from "./backupSettingValue";
import { estimateSpace, type SpaceFacts } from "./estimateSpace";

const MB = 1_000_000;
const facts: SpaceFacts = {
  copyBytes: 10 * MB,
  incrementalBytes: null,
  monthlyGrowthBytes: null,
  files: {
    photos: { count: 200, bytes: 30 * MB },
    documents: { count: 3, bytes: 1 * MB },
    sheets: { count: 8, bytes: 12 * MB },
    captures: { count: 2, bytes: 2 * MB },
  },
};
const initials = backupSettingValues({}, "produccion");

describe("estimateSpace", () => {
  it("RF-CF-32: with the initial settings, only the database: 35 copies, and one annual more in a year", () => {
    expect(estimateSpace(initials, facts)).toEqual({
      ...{ copies: 35, database: 350 * MB, files: [], today: 350 * MB, inAYear: 360 * MB },
      isGuess: false,
    });
  });

  it("RF-CF-32: what is chosen goes once, however many copies there are", () => {
    const settings = { ...initials, backupFilesPhotos: 1, backupFilesSheets: 1 };
    expect(chosenFileKinds(settings)).toEqual(["photos", "sheets"]);
    const estimate = estimateSpace(settings, facts);
    expect(estimate?.files).toEqual([
      { kind: "photos", bytes: 30 * MB },
      { kind: "sheets", bytes: 12 * MB },
    ]);
    expect([estimate?.today, estimate?.inAYear]).toEqual([392 * MB, 402 * MB]);
  });

  it("RF-CF-32: growing, the recent copies are as big as in a year and each monthly one as in its month", () => {
    // 23 recent of 22 MB, 12 monthly from 22 down to 11, and today's annual.
    const estimate = estimateSpace(initials, { ...facts, monthlyGrowthBytes: MB });
    expect(estimate?.inAYear).toBe((23 * 22 + (22 * 12 - 66) + 10) * MB);
  });

  it("RF-CF-10: fewer kept, less space; monthly ones of more than a year are of today's size", () => {
    const none = { backupKeepFrequent: 0, backupKeepDaily: 1, backupKeepWeekly: 0, backupKeepManual: 0 };
    const few = { ...initials, ...none, backupKeepMonthly: 0, backupAnnualYears: 0 };
    expect(estimateSpace(few, facts)).toMatchObject({ copies: 1, today: 10 * MB, inAYear: 10 * MB });
    const many = { ...few, backupKeepMonthly: 24 };
    expect(estimateSpace(many, { ...facts, monthlyGrowthBytes: MB })?.inAYear).toBe(
      (22 + (22 * 12 - 66) + 12 * 10) * MB,
    );
  });

  it("RF-CF-34: with incremental ones, the frequent and the daily take less; the rest are full", () => {
    // 8 and 7 kept, a full one a week: 1 full, one more that the oldest need, and 14 incremental; 20 more always full.
    const on = { ...initials, backupIncremental: 1 };
    const real = estimateSpace(on, { ...facts, incrementalBytes: 1 * MB });
    expect(real).toMatchObject({ copies: 36, database: (2 + 1.4 + 20) * 10 * MB, isGuess: false });
    expect(estimateSpace(on, facts)).toMatchObject({ database: (2 + 2.1 + 20) * 10 * MB, isGuess: true });
    const daily = estimateSpace({ ...on, backupFullEveryDays: 1 }, { ...facts, incrementalBytes: 1 * MB });
    expect(daily?.database).toBe((8 + 0.8 + 20) * 10 * MB);
  });

  it("RF-CF-32: without any copy there is nothing to estimate from", () => {
    expect(estimateSpace(initials, { ...facts, copyBytes: null })).toBeNull();
  });
});

it("RF-CF-13: the alert of changes without a copy follows the most that may be lost", () => {
  expect(uncopiedAlertHours({ backupEveryHours: 2 })).toBe(4);
});
