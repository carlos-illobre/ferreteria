// How the anomalies of the restore test show (CU-03, CU-20, RF-CF-18, ADR-0048 §10 and §11.10), with the words
// approved in D9.
import { describe, expect, it } from "vitest";
import type { AnomalyData, AnomalyDetail } from "@shared/anomalies/types";
import { lookOf } from "./anomaliesFixtures";

const facts = (note: string, rows: [string, string][]): AnomalyDetail => ({
  type: "facts",
  note,
  facts: rows,
});

// Sunday 13 December at 18:00 in Argentina; now is Wednesday 16 at 12:00.
const startedAt = "2026-12-13T21:00:00.000Z";
const bad = {
  isCopyBad: true,
  startedAt,
  reason: "testDownloadChanged",
  copyKind: "diaria",
  copyAt: "2026-12-06T23:15:00.000Z",
} as const;

describe("the anomalies of the restore test", () => {
  it("RF-CF-18: a copy that came down different, as approved", async () => {
    expect(await lookOf("backupTestFailed", "x", bad)).toMatchObject({
      kind: "backup",
      title: "La prueba de restauración falló",
      what: "Prueba del domingo",
      detail: facts(
        "La copia que se bajó de Google Drive no es igual a la que se subió: no se podría restaurar.",
        [
          ["Copia probada", "Diaria del 06/12"],
          ["Motivo", "No coincide con la que se subió"],
        ],
      ),
      fix: "Marcar revisada",
      alt: "Ver las copias",
      origin: "/backups",
      reviewMode: "confirm",
    });
  });

  it.each([
    ["testDamaged", "no pasó la revisión", "No pasó la revisión"],
    ["testRowsChanged", "no tiene los datos que tenía al hacerla", "No tiene los datos que tenía al hacerla"],
    [
      "testNotUpToDate",
      "no se pudo poner al día con la versión de hoy",
      "No se pudo poner al día con la versión de hoy",
    ],
  ] as const)("RF-CF-18: %s says why the copy would not be restored", async (reason, note, fact) => {
    const annual = { ...bad, reason, copyKind: "anual", copyAt: "2025-12-31T23:15:00.000Z" } as const;
    expect((await lookOf("backupTestFailed", "x", annual))?.detail).toEqual(
      facts(`La copia que se bajó de Google Drive ${note}: no se podría restaurar.`, [
        ["Copia probada", "Anual del 31/12/2025"],
        ["Motivo", fact],
      ]),
    );
  });

  it.each<[Partial<AnomalyData<"backupTestFailed">>, string]>([
    [{ reason: "unreachable" }, "No se pudo llegar a Google Drive"],
    [
      { reason: "noSpace", room: { freePercent: 7, neededPercent: 10 } },
      "Poco espacio libre en el servidor (7 %)",
    ],
  ])("RF-CF-18: a test that stopped with %j says it judged no copy", async (why, motive) => {
    const stopped = { isCopyBad: false, startedAt, room: null, ...why } as AnomalyData<"backupTestFailed">;
    expect((await lookOf("backupTestFailed", "x", stopped))?.detail).toEqual(
      facts(
        "La prueba no se pudo terminar: no se sabe si las copias se podrían restaurar. La próxima vuelve a probar.",
        [["Motivo", motive]],
      ),
    );
  });

  it.each([
    ["2026-12-16T12:00:00.000Z", "Prueba de hoy"],
    ["2026-12-15T21:00:00.000Z", "Prueba de ayer"],
    ["2026-12-01T21:00:00.000Z", "Prueba del 01/12"],
  ])("ADR-0048 §11.10: a slow test of %s: «%s»", async (at, what) => {
    const shown = await lookOf("backupTestSlow", "x", { startedAt: at, minutes: 125, alertMinutes: 30 });
    expect(shown).toMatchObject({ title: "La prueba de restauración tardó mucho", what });
    expect(shown?.detail).toMatchObject({
      note: "Bajar y comprobar las copias tardó más de lo previsto: restaurar una de verdad también tardaría.",
      facts: [
        ["Tardó", "125 minutos"],
        ["Aviso a los", "30 minutos"],
      ],
    });
  });
});
