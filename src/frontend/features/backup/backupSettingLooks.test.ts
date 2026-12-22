// RF-CF-04 ADR-0048 §8: «Copias de seguridad» shows every setting of §8 once, in its group.
import { describe, expect, it } from "vitest";
import { backupSettingNames } from "@shared/backup/backupSettingNames";
import { backupSettingGroups } from "./backupSettingLooks";

describe("backupSettingGroups", () => {
  it("RF-CF-04: every setting with a name is in one group, once", () => {
    const shown = backupSettingGroups.flatMap(({ ids }) => ids);
    expect(shown).toHaveLength(new Set(shown).size);
    expect(new Set(shown)).toEqual(new Set(Object.keys(backupSettingNames)));
  });
});
