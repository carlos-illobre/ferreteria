// RF-CF-04 RF-CF-32 ADR-0048 §8: «Copias de seguridad» shows every setting once: the first ones, what goes, and the rest in its group.
import { describe, expect, it } from "vitest";
import { fileKindSettings } from "@shared/backup/backupFileKinds";
import { backupSettingNames } from "@shared/backup/backupSettingNames";
import { backupSettingGroups, copyModeSettings, mainSettings } from "./backupSettingLooks";

describe("backupSettingGroups", () => {
  it("RF-CF-04: every setting with a name is in one place, once", () => {
    const files = Object.values(fileKindSettings);
    const shown = [
      ...mainSettings,
      ...copyModeSettings,
      ...files,
      ...backupSettingGroups.flatMap(({ ids }) => ids),
    ];
    expect(shown).toHaveLength(new Set(shown).size);
    expect(new Set(shown)).toEqual(new Set(Object.keys(backupSettingNames)));
  });
});
