// RF-AU-05 (S4 UI-3): the phrase of an entry names its target as it was named then, without the marks that would turn
// the rest of the phrase around («Le dio el rol Ventas‮txt.nimdA a …» reads as given to «Admin.txt»).
import { describe, expect, it } from "vitest";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { targetName } from "./targetName";

const entry = (name: string | null): AuditEntrySummary =>
  ({ targets: [{ kind: "role", id: "r1", name }] }) as unknown as AuditEntrySummary;

describe("targetName", () => {
  it("S4 UI-3: the name, without marks that turn its direction; none, the words for none", () => {
    expect(targetName(entry("Ventas\u202Etxt.nimdA"), "role", "un rol")).toBe("Ventastxt.nimdA");
    expect(targetName(entry("Mostrador"), "role", "un rol")).toBe("Mostrador");
    expect(targetName(entry(null), "role", "un rol")).toBe("un rol");
  });
});
