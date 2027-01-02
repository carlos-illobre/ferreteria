// The store of «Copias de seguridad», its settings (RF-CF-04, ADR-0048 §8; ADR-0046 «Stores del frontend»): a value is
// a whole number within its range («Entre 1 y 8»); what changed and what is out of range.
import { describe, expect, it } from "vitest";
import type { BackupSettingShown } from "@shared/backup/types";
import { createBackup, typedValue } from "./createBackup";
import { backupMockData } from "./mocks/backupMockData";

const everyHours: BackupSettingShown = {
  id: "backupEveryHours",
  unit: "hours",
  value: 2,
  initial: 2,
  min: 1,
  max: 8,
};

describe("typedValue", () => {
  it.each([
    ["4", 4],
    [" 8 ", 8],
    ["1", 1],
    ["0", null],
    ["9", null],
    ["2,5", null],
    ["-1", null],
    ["", null],
    [undefined, null],
  ])("RF-CF-04: «%s» in «Entre 1 y 8» is %s", (text, value) => {
    expect(typedValue(everyHours, text)).toBe(value);
  });
});

describe("createBackup", () => {
  it("RF-CF-04: the fields show the values in use; a valid change waits, one out of range is marked", () => {
    const store = createBackup(backupMockData.default(), null);
    expect(store.typed.value).toMatchObject({ backupEveryHours: "2", backupClosingCopy: "1" });
    store.typed.value = { ...store.typed.value, backupEveryHours: "4", backupKeepDaily: "0" };
    expect(store.changed.value.map(({ id }) => id)).toEqual(["backupEveryHours"]);
    expect(store.invalid.value.map(({ id }) => id)).toEqual(["backupKeepDaily"]);
  });

  it("RF-CF-32: the estimate follows what is typed; one out of range counts as the value in use", () => {
    const store = createBackup(backupMockData.default(), null);
    const before = store.estimate.value?.copies ?? 0;
    store.typed.value = { ...store.typed.value, backupKeepDaily: "10" };
    expect(store.estimate.value?.copies).toBe(before + 3);
    store.typed.value = { ...store.typed.value, backupKeepDaily: "" };
    expect(store.estimate.value?.copies).toBe(before);
    expect(createBackup(backupMockData.unconfigured(), null).estimate.value).toBeNull();
  });

  it("RF-CF-34: both ways are estimated with what is typed, whatever is chosen", () => {
    const store = createBackup(backupMockData.default(), null);
    const { full, incremental } = store.byMode.value ?? {};
    expect(store.estimate.value).toEqual(full);
    expect(incremental?.today).toBeLessThan(Number(full?.today));
    store.typed.value = { ...store.typed.value, backupIncremental: "1" };
    expect(store.estimate.value).toEqual(incremental);
    expect(createBackup(backupMockData.unconfigured(), null).byMode.value).toBeNull();
  });

  it("ADR-0048 §3: what Google's consent ended in stays with the store", () => {
    expect(createBackup(backupMockData.new(), "connected").driveReturn).toBe("connected");
  });
});
