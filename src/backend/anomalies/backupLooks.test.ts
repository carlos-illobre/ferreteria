// How the anomalies of the copies show (CU-03, CU-20, RF-CF-13, ADR-0048 §11.10), with the words approved in D9.
import { describe, expect, it } from "vitest";
import type { AnomalyDetail } from "@shared/anomalies/types";
import { seededApp } from "@backend/app/seededApp";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { addAnomaly, lookOf, type LookCase } from "./anomaliesFixtures";

const look = { kind: "backup", fix: "Marcar revisada", alt: "Ver las copias", origin: "/backups" } as const;
const facts = (note: string, rows: [string, string][]): AnomalyDetail => ({
  type: "facts",
  note,
  facts: rows,
});

// 12:00 of Wednesday 16 December in Argentina is now; these are 12:00 and 10:00 of the day before.
const yesterdayNoon = "2026-12-15T15:00:00.000Z";
const yesterdayTen = "2026-12-15T13:00:00.000Z";
const sizes = { startedAt: "2026-12-16T09:00:00.000Z", beforeBytes: 48_000_000 };

const cases: LookCase[] = [
  {
    ...{ id: "ADR-0048 §8, a copy without room", type: "backupCopyFailed", subject: "x" },
    data: {
      startedAt: yesterdayNoon,
      reason: "noSpace",
      room: { freePercent: 7, neededPercent: 10 },
      lastGoodAt: yesterdayTen,
    },
    look: {
      title: "Falló una copia de seguridad",
      what: "Copia de las 12:00 · poco espacio en el servidor",
      detail: facts(
        "No se pudo armar la copia: quedaba menos del 10 % libre en el servidor. Las copias anteriores siguen en Google Drive.",
        [
          ["Motivo", "Poco espacio libre en el servidor (7 %)"],
          ["Última copia buena", "Ayer, 10:00"],
        ],
      ),
    },
  },
  {
    ...{ id: "RF-CF-13, a copy that did not reach Drive", type: "backupCopyFailed", subject: "x" },
    data: { startedAt: yesterdayNoon, reason: "unreachable", room: null, lastGoodAt: yesterdayTen },
    look: {
      what: "Copia de las 12:00 · no se pudo llegar a Google Drive",
      detail: facts("No se pudo llegar a Google Drive. Las copias anteriores siguen en Google Drive.", [
        ["Motivo", "No se pudo llegar a Google Drive"],
        ["Última copia buena", "Ayer, 10:00"],
      ]),
    },
  },
  {
    ...{ id: "RF-CF-13, a copy without Drive connected", type: "backupCopyFailed", subject: "x" },
    data: { startedAt: yesterdayNoon, reason: "notConnected", room: null, lastGoodAt: null },
    look: {
      what: "Copia de las 12:00 · Google Drive no está conectado",
      detail: facts("Google Drive no está conectado. Hasta que se arregle, no se hacen copias.", [
        ["Motivo", "Google Drive no está conectado"],
        ["Última copia buena", "Todavía no hay ninguna"],
      ]),
    },
  },
  {
    ...{ id: "RF-CF-13, changes uncopied", type: "backupUncopied", subject: "x" },
    data: { hours: 5, alertHours: 4, lastGoodAt: "2026-12-15T19:00:00.000Z" },
    look: {
      title: "Hay cambios sin copiar hace 5 horas",
      what: "Desde ayer, 16:00",
      detail: facts(
        "Hubo ventas y cambios que todavía no están en ninguna copia. El aviso salta pasadas las 4 horas.",
        [
          ["Última copia buena", "Ayer, 16:00"],
          ["Aviso a las", "4 horas"],
        ],
      ),
    },
  },
  {
    ...{ id: "RF-CF-13, a copy that shrank", type: "backupSizeJump", subject: "x" },
    data: { ...sizes, bytes: 11_000_000, percent: 77 },
    look: {
      title: "Una copia achicó mucho",
      what: "Copia de las 06:00",
      detail: {
        type: "compare",
        expected: ["Copia anterior", "48 MB"],
        found: ["Esta copia", "11 MB"],
        note: "Achicó 77 %. Puede ser que se hayan borrado muchos datos, o un ataque que los cifró. Revisalo antes de que se borren las copias viejas.",
      },
    },
  },
  {
    ...{ id: "RF-CF-13, a copy that grew", type: "backupSizeJump", subject: "x" },
    data: { ...sizes, bytes: 96_000_000, percent: 100 },
    look: {
      title: "Una copia creció mucho",
      detail: {
        type: "compare",
        expected: ["Copia anterior", "48 MB"],
        found: ["Esta copia", "96 MB"],
        note: "Creció 100 %. Puede ser que se hayan cargado muchos datos de una vez. Revisá que sea lo que esperabas.",
      },
    },
  },
  {
    ...{ id: "ADR-0048 §11.6, a copy gone from Drive", type: "backupCopyMissing", subject: "x" },
    data: { copyKind: "diaria", copyAt: "2026-12-08T23:15:00.000Z", seenAt: "2026-12-14T02:10:00.000Z" },
    look: {
      title: "Desapareció una copia de Google Drive",
      what: "Copia diaria del 08/12",
      detail: facts(
        "La aplicación no la sacó: alguien la borró en Google Drive, o usó el acceso de la aplicación para hacerlo.",
        [
          ["Copia", "Diaria del 08/12"],
          ["Se vio que faltaba", "Domingo, 23:10"],
        ],
      ),
    },
  },
  {
    ...{ id: "ADR-0048 §3, Drive cut by Google", type: "backupDriveCut", subject: "x", data: {} },
    look: {
      title: "Google desconectó Drive",
      what: "Ahí no se guardan copias hasta conectarlo de nuevo",
      detail: null,
    },
  },
];

describe("the anomalies of the copies", () => {
  it.each(cases)("$id", async ({ type, subject, data, look: shown }) => {
    expect(await lookOf(type, subject, data)).toMatchObject({ ...look, ...shown, reviewMode: "confirm" });
  });

  it("RF-AN-04: the app opens them by itself, so «Quién» is Ferrebress", async () => {
    const app = await seededApp();
    await addAnomaly(app, { type: "backupDriveCut", subject: "x", data: {}, isByUser: false });
    expect((await shownAnomalies(app))[0]?.who).toBe("Ferrebress");
  });
});
