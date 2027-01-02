// RF-CF-34: «Volver a los valores recomendados»: what it would change, said in words; it fills the form and nothing else.
import { describe, expect, it } from "vitest";
import type { BackupSettingId } from "@shared/backup/backupSettings";
import { backupActions } from "./backupActions";
import { createBackup } from "./createBackup";
import { backupMockData } from "./mocks/backupMockData";
import { recommendedChanges } from "./recommended";

const typing = (texts: Partial<Record<BackupSettingId, string>>) => {
  const data = backupMockData.default();
  const settings = data.settings.map((one) => ({ ...one, value: one.initial }));
  const store = createBackup({ ...data, settings }, null);
  store.typed.value = { ...store.typed.value, ...texts };
  return { ...store, ...backupActions(store) };
};

describe("the recommended values", () => {
  it("RF-CF-34: none changes when they are already those", () => {
    expect(recommendedChanges(typing({}))).toEqual([]);
  });

  it.each<[BackupSettingId, string, string, string]>([
    ["backupEveryHours", "1", "1 hora", "2 horas"],
    ["backupFullEveryDays", "1", "1 día", "7 días"],
    ["backupKeepManual", "1", "1 copia", "3 copias"],
    ["backupSizeJumpPercent", "20", "20 %", "50 %"],
    ["backupClosingMinutes", "1", "1 min", "15 min"],
    ["backupKeepDaily", "", "vacío", "7 copias"],
    ["backupClosingCopy", "0", "No", "Sí"],
    ["backupFilesPhotos", "1", "Sí", "No"],
    ["backupIncremental", "1", "Sí", "No"],
  ])("RF-CF-34: %s typed «%s» is said «%s» to «%s»", (id, text, ...[from, to]) => {
    const changes = recommendedChanges(typing({ [id]: text }));
    expect(changes).toMatchObject([{ setting: { id }, from, to }]);
  });

  it("RF-CF-34: it fills the form with all of them, closes, and «Descartar» leaves what was in use", () => {
    const store = typing({ backupEveryHours: "99", backupIncremental: "1" });
    store.data.value = {
      ...store.data.value,
      settings: store.data.value.settings.map((one) =>
        one.id === "backupKeepDaily" ? { ...one, value: 9 } : one,
      ),
    };
    store.isAskingRecommended.value = true;
    store.toRecommended();
    expect(store.isAskingRecommended.value).toBe(false);
    expect(recommendedChanges(store)).toEqual([]);
    expect(store.changed.value.map(({ id }) => id)).toEqual(["backupKeepDaily"]);
    store.discard();
    expect(store.typed.value.backupKeepDaily).toBe("9");
  });
});
