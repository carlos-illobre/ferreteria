// RF-CF-04, ADR-0048 §8: what the client sends to save the backup settings; the server checks the range of its own
// environment again.
import * as v from "valibot";
import { expect, it } from "vitest";
import { saveBackupSettingsSchema } from "./schemas";

const isValid = (values: Record<string, number>): boolean =>
  v.safeParse(saveBackupSettingsSchema, { values }).success;

it.each([
  [{ backupEveryHours: 4, backupClosingCopy: 0 }, true],
  [{ backupAnnualYears: 0 }, true],
  [{ backupEveryHours: 9 }, false],
  [{ backupEveryHours: 1.5 }, false],
  [{ backupClosingCopy: 2 }, false],
  [{ unknown: 1 }, false],
])("RF-CF-04: %j is %s", (values, valid) => {
  expect(isValid(values)).toBe(valid);
});
