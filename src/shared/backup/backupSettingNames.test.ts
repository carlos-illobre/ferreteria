// RF-CF-04, ADR-0048 §8: «Copias de seguridad» names each setting of §8 (15 numbers and 2 switches), and only those.
import { describe, expect, it } from "vitest";
import { backupSettingNames } from "./backupSettingNames";
import { backupSettings } from "./backupSettings";

// Their field is of «Todo número se configura en Administración» (ADR-0048 §9).
const elsewhere = [
  "backupDriveTries",
  "backupRetrySeconds",
  "backupDriveTimeoutSeconds",
  "backupUploadPartMebibytes",
];

describe("backupSettingNames", () => {
  it("ADR-0048 §8: every setting of the table has a name; the other numbers of the copies have none", () => {
    const named = Object.keys(backupSettingNames);
    expect(named).toHaveLength(17);
    expect(new Set([...named, ...elsewhere])).toEqual(new Set(Object.keys(backupSettings)));
  });

  it("RF-CF-13: each name is plain text that fits the notice of a changed setting", () => {
    for (const name of Object.values(backupSettingNames)) expect(name.length).toBeLessThanOrEqual(100);
  });
});
