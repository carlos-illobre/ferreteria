// CU-04: how the anomalies of a supplier's sheet show (RF-LP-02, RF-LP-04, RF-LP-06, RF-AN-03). A sheet no parser
// reads is resolved in one tap: «Pedir el lector nuevo» or «Descartar la planilla» (RF-AN-02).
import type { InferOutput } from "valibot";
import { listAnomalyKinds as kinds } from "@shared/anomalies/kinds/listAnomalyKinds";
import type { AnomalyType } from "@shared/anomalies/types";
import type { ParserRequest } from "@shared/lists/types";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { count, percent } from "./anomalyFigures";
import { compare, parsed, productPath, reviewOnly, type Look, type LookFacts } from "./anomalyLook";

export const DISCARD = "Descartar la planilla";

const lists = { alt: "Ver en Planillas", origin: "/lists" } as const;

const ASK_NOTE =
  "Ferrebress todavía no sabe leer este formato. Pedí el lector nuevo: lo arma una IA y, cuando esté listo, la planilla se importa sola y esta anomalía se cierra.";

const sheetFacts = (sheets: { rows: number }[]): [string, string][] =>
  sheets.length
    ? [
        ["Hojas", count(sheets.length)],
        ["Filas", count(sheets.reduce((sum, sheet) => sum + sheet.rows, 0))],
      ]
    : [];

// RF-LP-04: closed by itself, its parser imported it; else how the asked one goes, if it was asked.
const requestOf = (facts: LookFacts, sheetId: string): ParserRequest | undefined =>
  facts.closedOn ? { on: facts.closedOn, state: "imported" } : facts.requests.get(sheetId);

const sheetWithoutParser: Look = (facts) => {
  const sheet = parsed(kinds.sheetWithoutParser.data, facts.data) ?? { sheetId: "", sheets: [] };
  const request = requestOf(facts, sheet.sheetId);
  return {
    kind: "parser",
    title: "Llegó una planilla que no sabemos leer",
    what: facts.subject,
    detail: {
      type: "parser",
      note: ASK_NOTE,
      facts: sheetFacts(sheet.sheets),
      ...(request ? { request } : {}),
    },
    fix: request?.state === "notRecognized" ? "Pedir el lector otra vez" : "Pedir el lector nuevo",
    alt: DISCARD,
    origin: "/lists",
  };
};

// RF-LP-02: not imported; someone fixes one of the two parsers, and it is marked reviewed with a comment.
const sheetTwoParsers: Look = ({ subject, data }) =>
  reviewOnly(
    { kind: "parser", title: "Dos lectores reconocen la planilla", what: subject, ...lists },
    {
      type: "parser",
      note: "No se importó: la reconocen dos lectores y hay que corregir uno.",
      facts: sheetFacts(parsed(kinds.sheetTwoParsers.data, data)?.sheets ?? []),
    },
  );

type Doubted = InferOutput<typeof kinds.priceDoubted.data>;

const doubtFacts = ({ supplier, priceE4, sheet, row }: Doubted): [string, string][] => [
  ["Proveedor", supplier],
  ["Precio de lista", priceE4 === null ? "Sin precio" : formatMoney(priceE4 / 10_000)],
  ...(row === null ? [] : [["Fila", `${row} de «${sheet}»`] as [string, string]]),
];

// RF-LP-24: it is settled from the product, over its supplier's row.
const priceDoubted: Look = ({ subject, data }) => {
  const look = { kind: "price", title: "Avisaron que un precio está mal", what: subject } as const;
  const facts = parsed(kinds.priceDoubted.data, data);
  if (!facts) return reviewOnly({ ...look, alt: "Ver el producto", origin: "/catalog" });
  const { note, productId } = facts;
  return reviewOnly(
    { ...look, alt: "Ver el producto", origin: productPath(productId) },
    { type: "facts", note: note ?? "No dijo por qué.", facts: doubtFacts(facts) },
  );
};

const vatAnswerChanged: Look = ({ subject, data }) => {
  const facts = parsed(kinds.vatAnswerChanged.data, data);
  return reviewOnly(
    { kind: "parser", title: "Cambió la respuesta del IVA", what: subject, ...lists },
    facts && compare(["Antes", facts.before], ["Ahora", facts.now]),
  );
};

const unreadRows: Look = ({ subject, data }) => {
  const facts = parsed(kinds.unreadRows.data, data);
  const what = facts ? `${subject} · ${count(facts.unreadRows)} de ${count(facts.rows)} filas` : subject;
  return reviewOnly({ kind: "parser", title: "Muchas filas no se pudieron leer", what, ...lists });
};

const costRise: Look = ({ subject, data }) => {
  const facts = parsed(kinds.costRise.data, data);
  const what = facts ? `${subject} · sube ${percent(facts.averageChangeE2 / 100)} en promedio` : subject;
  return reviewOnly({
    kind: "price",
    title: "Un proveedor subió mucho los costos",
    what,
    alt: "Ver el historial",
    origin: "/price-history",
  });
};

export const listLooks = {
  sheetWithoutParser,
  sheetTwoParsers,
  priceDoubted,
  vatAnswerChanged,
  unreadRows,
  costRise,
} satisfies Partial<Record<AnomalyType, Look>>;
