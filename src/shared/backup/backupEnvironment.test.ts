// ADR-0048 §2, ADR-0057 §1 and §5 (RF-CF-11, RF-CF-23, RF-CF-24): BACKUP_ENVIRONMENT names one of the three
// installations; only production and tests copy, and each restores its own copies but preproduction, production's.
import { expect, it } from "vitest";
import {
  backupEnvironmentOf,
  installEnvironmentOf,
  isPreproduction,
  isUnknownInstallation,
  restoredEnvironmentOf,
} from "./backupEnvironment";

it.each([
  ["produccion", "produccion", "produccion"],
  ["pruebas", "pruebas", "pruebas"],
  ["preproduccion", "preproduccion", null],
  [undefined, null, null],
  ["", null, null],
  ["Produccion", null, null],
])(
  "ADR-0057 §1: BACKUP_ENVIRONMENT=%j is the installation %j, which copies as %j",
  (value, install, copies) => {
    expect([installEnvironmentOf(value), backupEnvironmentOf(value)]).toEqual([install, copies]);
  },
);

it.each([
  ["produccion", "produccion"],
  ["pruebas", "pruebas"],
  ["preproduccion", "produccion"],
] as const)("RF-CF-24: %s restores the copies of %s", (installation, restored) => {
  expect(restoredEnvironmentOf(installation)).toBe(restored);
});

it.each([
  ["preproduccion", true],
  ["produccion", false],
  ["pruebas", false],
  [undefined, false],
])("RF-CF-21: BACKUP_ENVIRONMENT=%j is preproduction: %j", (value, isIt) => {
  expect(isPreproduction(value)).toBe(isIt);
});

// S7 SRV-1: whatever is not one of the three names, however close, is unknown: never taken for another one.
it.each([
  ["preproduccion", false],
  ["produccion", false],
  ["pruebas", false],
  [undefined, true],
  ["", true],
  ["preproduccion ", true],
  ['"preproduccion"', true],
  ["Preproduccion", true],
  ["preproducción", true],
  ["Produccion", true],
])("RF-CF-21 (S7 SRV-1): BACKUP_ENVIRONMENT=%j is unknown: %j", (value, isIt) => {
  expect(isUnknownInstallation(value)).toBe(isIt);
});
