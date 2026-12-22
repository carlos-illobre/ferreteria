// ADR-0048 §2, capas 2 and 4: a copy is named for its app, environment, UTC start and kind; without the app or a
// known environment the copies are not configured.
import { describe, expect, it } from "vitest";
import { copyBaseName, copyTargetOf } from "./copyTarget";

describe("copyTarget", () => {
  it.each([
    [
      { BACKUP_APP: "ferrebress", BACKUP_ENVIRONMENT: "produccion" },
      { app: "ferrebress", environment: "produccion" },
    ],
    [
      { BACKUP_APP: " ferrebress ", BACKUP_ENVIRONMENT: "pruebas" },
      { app: "ferrebress", environment: "pruebas" },
    ],
    [{ BACKUP_ENVIRONMENT: "pruebas" }, null],
    [{ BACKUP_APP: "ferrebress" }, null],
    [{ BACKUP_APP: "ferrebress", BACKUP_ENVIRONMENT: "staging" }, null],
  ])("ADR-0048 §2: %j is %j", (env, target) => {
    expect(copyTargetOf(env)).toEqual(target);
  });

  it.each([
    ["2026-12-20T06:00:59.000Z", "frecuente", "ferrebress-produccion-2026-12-20T0600Z-frecuente"],
    ["2027-01-01T23:15:00.000Z", "anual", "ferrebress-produccion-2027-01-01T2315Z-anual"],
  ] as const)("ADR-0048 §2 capa 4: a %s %s copy is %s", (at, kind, name) => {
    expect(copyBaseName({ app: "ferrebress", environment: "produccion" }, { kind, at: new Date(at) })).toBe(
      name,
    );
  });
});
