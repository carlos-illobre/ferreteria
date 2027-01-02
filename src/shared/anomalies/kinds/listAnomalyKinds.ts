// CU-04, RF-AN-03: the anomalies of the suppliers' sheets (RF-LP-02, RF-LP-04, RF-LP-06), with what each stores.
// Everyone with anomalies.view sees them (ADR-0052 §2); how Anomalías draws them: backend/anomalies/listLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { businessKind } from "./businessKind";

// What the anomaly shows of a sheet's file (RF-AN-02).
const sheets = v.array(v.object({ name: v.string(), rows: v.number() }));

export const listAnomalyKinds = {
  // RF-LP-02: no parser recognises the sheet (closes by itself once imported, RF-LP-04).
  sheetWithoutParser: declareKind({
    ...businessKind,
    id: "sheetWithoutParser",
    data: v.object({ sheetId: v.string(), sheets }),
    title: "Llegó una planilla que no sabemos leer",
    text: (data) => `Hojas: ${data.sheets.length}`,
  }),
  // RF-LP-02: two parsers recognise it; it is not imported.
  sheetTwoParsers: declareKind({
    ...businessKind,
    id: "sheetTwoParsers",
    data: v.object({ sheetId: v.string(), sheets, parserIds: v.array(v.string()) }),
    title: "Dos lectores reconocen la planilla",
    text: ({ parserIds }) => `La reconocen: ${parserIds.join(", ")}`,
  }),
  // RF-LP-06: the VAT answer for a format changed; how the screen said each one («Con IVA»).
  vatAnswerChanged: declareKind({
    ...businessKind,
    id: "vatAnswerChanged",
    data: v.object({ parserId: v.string(), before: v.string(), now: v.string() }),
    title: "Cambió la respuesta del IVA",
    text: ({ before, now }) => `Antes: ${before}. Ahora: ${now}`,
  }),
  // A supplier's cost rose more than the threshold.
  costRise: declareKind({
    ...businessKind,
    id: "costRise",
    data: v.object({ averageChangeE2: v.number() }),
    title: "Un proveedor subió mucho los costos",
    text: ({ averageChangeE2 }) => `Sube ${averageChangeE2 / 100} % en promedio`,
  }),
  // RF-LP-24: somebody said that a product's price is not the one of its supplier's sheet; closes once settled.
  priceDoubted: declareKind({
    ...businessKind,
    id: "priceDoubted",
    data: v.object({
      ...{ productId: v.string(), supplier: v.string(), priceE4: v.nullable(v.number()) },
      ...{ sheet: v.nullable(v.string()), row: v.nullable(v.number()), note: v.nullable(v.string()) },
    }),
    title: "Avisaron que un precio está mal",
    text: ({ supplier, row }) => (row === null ? supplier : `${supplier}, fila ${row}`),
  }),
  // Many rows of the list could not be read.
  unreadRows: declareKind({
    ...businessKind,
    id: "unreadRows",
    data: v.object({ unreadRows: v.number(), rows: v.number() }),
    title: "Muchas filas no se pudieron leer",
    text: ({ unreadRows, rows }) => `${unreadRows} de ${rows} filas sin leer`,
  }),
};
