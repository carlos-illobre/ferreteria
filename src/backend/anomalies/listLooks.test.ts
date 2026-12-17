// How the anomalies of a supplier's sheet show (CU-03, CU-04, RF-AN-03, RF-LP-02, RF-LP-04, RF-LP-06).
import { describe, expect, it } from "vitest";
import { seededApp } from "@backend/app/seededApp";
import { addAnomaly, addPendingSheet, lookOf, storedLookOf, type LookCase } from "./anomaliesFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";

const lists = { alt: "Ver en Planillas", origin: "/lists", fix: "Marcar revisada" };

const cases: LookCase[] = [
  {
    id: "RF-LP-02",
    type: "sheetTwoParsers",
    subject: "lista.xlsx",
    data: { sheetId: "s1", sheets: [{ name: "Lista", rows: 120 }], parserIds: ["erpa", "ixnova"] },
    look: {
      kind: "parser",
      title: "Dos lectores reconocen la planilla",
      detail: {
        type: "parser",
        note: "No se importó: la reconocen dos lectores y hay que corregir uno.",
        facts: [
          ["Hojas", "1"],
          ["Filas", "120"],
        ],
      },
      ...lists,
    },
  },
  {
    id: "RF-LP-06",
    type: "vatAnswerChanged",
    subject: "ERPA",
    data: { parserId: "erpa", before: "Sin IVA", now: "Con IVA" },
    look: {
      kind: "parser",
      title: "Cambió la respuesta del IVA",
      detail: { type: "compare", expected: ["Antes", "Sin IVA"], found: ["Ahora", "Con IVA"] },
      ...lists,
    },
  },
  {
    id: "RF-AN-03",
    type: "unreadRows",
    subject: "IXNOVA",
    data: { unreadRows: 140, rows: 1318 },
    look: {
      kind: "parser",
      title: "Muchas filas no se pudieron leer",
      what: "IXNOVA · 140 de 1.318 filas",
      ...lists,
    },
  },
  {
    id: "RF-AN-03",
    type: "costRise",
    subject: "ERPA",
    data: { averageChangeE2: 1250 },
    look: {
      kind: "price",
      title: "Un proveedor subió mucho los costos",
      what: "ERPA · sube 13 % en promedio",
      alt: "Ver el historial",
      origin: "/price-history",
    },
  },
];

const plain = [
  ["sheetTwoParsers", "Dos lectores reconocen la planilla"],
  ["vatAnswerChanged", "Cambió la respuesta del IVA"],
  ["unreadRows", "Muchas filas no se pudieron leer"],
  ["costRise", "Un proveedor subió mucho los costos"],
] as const;

describe("the anomalies of a sheet", () => {
  it.each(cases)("$id: $type", async ({ type, subject, data, look }) => {
    expect(await lookOf(type, subject, data)).toMatchObject(look);
  });

  it.each(plain)("RF-AN-01: %s with other data shows its title", async (type, title) => {
    expect(await storedLookOf(type, "Algo", null)).toMatchObject({
      title,
      what: "Algo",
      fix: "Marcar revisada",
    });
  });

  it("RF-LP-02: one no parser reads shows what the file has; it asks for the parser or discards the file", async () => {
    const app = await seededApp();
    await addPendingSheet(app);
    expect((await shownAnomalies(app))[0]).toMatchObject({
      kind: "parser",
      title: "Llegó una planilla que no sabemos leer",
      what: "lista-precios-dic.csv",
      detail: {
        type: "parser",
        facts: [
          ["Hojas", "1"],
          ["Filas", "2"],
        ],
      },
      fix: "Pedir el lector nuevo",
      alt: "Descartar la planilla",
      origin: "/lists",
    });
  });

  it("RF-LP-02, RF-LP-04: asked, it says the day; not recognised, it is asked again", async () => {
    const app = await seededApp();
    const { sheetId } = await addPendingSheet(app);
    const ask = (state: "waiting" | "notRecognized") =>
      app.db
        .updateTable("supplier_sheet")
        .set({ parser_requested_at: "2026-12-11T13:00:00.000Z", parser_request_state: state })
        .where("id", "=", sheetId)
        .execute();
    await ask("waiting");
    expect((await shownAnomalies(app))[0]?.detail).toMatchObject({
      request: { on: "11/12", state: "waiting" },
    });
    await ask("notRecognized");
    expect((await shownAnomalies(app))[0]).toMatchObject({
      detail: { request: { on: "11/12", state: "notRecognized" } },
      fix: "Pedir el lector otra vez",
    });
  });

  it("RF-LP-04: imported by its new parser, it closed by itself", async () => {
    const app = await seededApp();
    await addAnomaly(app, {
      type: "sheetWithoutParser",
      subject: "IXNOVA lista 48.xlsx",
      data: { sheetId: "gone", sheets: [] },
    });
    await app.db.updateTable("anomaly").set({ closed_at: "2026-11-25T12:00:00.000Z" }).execute();
    expect((await shownAnomalies(app))[0]).toMatchObject({
      detail: { type: "parser", facts: [], request: { on: "25/11", state: "imported" } },
      review: { label: "Se cerró sola", comment: "El lector nuevo importó la planilla el 25/11." },
    });
  });

  it("RF-LP-02: one with other data still asks for the parser", async () => {
    expect(await storedLookOf("sheetWithoutParser", "Algo", null)).toMatchObject({
      detail: { type: "parser", facts: [] },
      fix: "Pedir el lector nuevo",
    });
  });
});
