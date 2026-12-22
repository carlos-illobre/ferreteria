// ADR-0048 §2: BACKUP_ENVIRONMENT names one of the two environments; anything else leaves the copies unconfigured.
import { expect, it } from "vitest";
import { backupEnvironmentOf } from "./backupEnvironment";

it.each([
  ["produccion", "produccion"],
  ["pruebas", "pruebas"],
  [undefined, null],
  ["", null],
  ["Produccion", null],
])("ADR-0048 §2: BACKUP_ENVIRONMENT=%j is %j", (value, environment) => {
  expect(backupEnvironmentOf(value)).toBe(environment);
});
