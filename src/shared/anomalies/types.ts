// An anomaly as the backend registers it (CU-03, RF-AN-01..03).
import type { InferOutput } from "valibot";
import type { ParserRequest } from "../lists/types";
import type { askParserSchema, resolveAnomalySchema } from "./schemas";

// The chip it is filtered by: a price, a sheet, the stock, a provisional product, the cash, an order or the photos
// for the AI test.
export type AnomalyKind = "price" | "parser" | "count" | "provisional" | "cash" | "order" | "photos";

// Every anomaly the MVP registers (RF-AN-03), with the use case that detects it.
export type AnomalyType =
  // CU-08, RF-IN-02: a movement leaves a counted product below zero.
  | "negativeStock"
  // CU-04, RF-LP-02: no parser recognises the sheet (closes by itself once imported, RF-LP-04).
  | "sheetWithoutParser"
  // CU-04, RF-LP-02: two parsers recognise it; it is not imported.
  | "sheetTwoParsers"
  // CU-04, RF-LP-06: the VAT answer for a format changed.
  | "vatAnswerChanged"
  // CU-04: a supplier's cost rose more than the threshold.
  | "costRise"
  // CU-04: many rows of the list could not be read.
  | "unreadRows"
  // CU-09, RF-PR-10: a manual price far from the suggested one.
  | "manualPrice"
  // CU-09: sold below cost.
  | "belowCost"
  // CU-09, RF-PR-13: a list changed a price in the seconds the charge waits for «Deshacer»; charged at the
  // price shown (on screen: «El precio cambió mientras se cobraba»).
  | "priceChangedAtCharge"
  // CU-10, RF-VE-08: a sale voided or returned.
  | "saleVoided"
  // CU-10, RF-VE-05: a sale loaded from paper (informative).
  | "paperSale"
  // CU-10, RF-VE-09: the cash close found a difference.
  | "cashDifference"
  // CU-11, RF-IN-05: a counted product counted again with another quantity.
  | "countDifference"
  // CU-12, RF-CO-06: a sent order past its expected day.
  | "lateOrder"
  // CU-13, RF-CO-07: what arrived differs from the order.
  | "receivingDifference"
  // CU-13, RF-CO-08: a delivery note line in no list.
  | "provisionalProduct"
  // CU-13, RF-CO-09: the invoice brings other prices than the order.
  | "invoicePrice"
  // CU-13: the employee corrected what was read from a photo.
  | "readingCorrected"
  // CU-18, RF-GE-10: the 20 examples for the AI test are kept (closes by itself once the provider is chosen).
  | "aiExamples";

// One of the two values compared, with its label. A number is an amount in pesos, which the screen writes as
// every screen writes money (below zero, with the minus sign and in red: CU-16); a text, anything else («9 un.»).
export type ComparedValue = [label: string, value: string | number];

// RF-GE-10: an example for the AI test as the owner checks it: its photo's address, «Remito 2» and what was
// confirmed, in words.
export interface ShownExample {
  id: string;
  photo: string;
  title: string;
  facts: [string, string][];
}

// What the anomaly shows to decide: two values side by side, an unread sheet, a suggested product, or the examples
// for the AI test.
export type AnomalyDetail =
  | { type: "compare"; expected: ComparedValue; found: ComparedValue; note?: string }
  | { type: "parser"; note: string; facts: [string, string][]; request?: ParserRequest }
  | { type: "match"; note: string; name: string; detail: string }
  | { type: "examples"; note: string; examples: ShownExample[] };

export interface AnomalyReview {
  // «Revisada el martes».
  label: string;
  comment: string;
}

export interface Anomaly {
  id: string;
  kind: AnomalyKind;
  title: string;
  // The product, file or amount it is about.
  what: string;
  when: string;
  // Days since it happened, for the date filter.
  daysAgo: number;
  who: string;
  detail: AnomalyDetail | null;
  // The two ways to resolve it: the suggested one and the other ("": only the suggested one).
  fix: string;
  alt: string;
  // The app path of the operation it comes from.
  origin: string;
  review: AnomalyReview | null;
}

// GET /api/anomalies/anomalies: open ones first, then the reviewed or closed ones; newest first in each.
export interface AnomaliesData {
  anomalies: Anomaly[];
}

// GET /api/anomalies/open: how many are open, for the menu's badge (RF-AN-01).
export interface OpenAnomalies {
  open: number;
}

export type ResolveAnomaly = InferOutput<typeof resolveAnomalySchema>;
export type AskParser = InferOutput<typeof askParserSchema>;

// POST /api/anomalies/resolve answers the anomaly as reviewed; POST /api/anomalies/askParser, how the asked parser
// goes (RF-LP-02).
export interface AnomalyResolved {
  id: string;
}

export interface ParserAsked {
  request: ParserRequest;
}

// GET /api/anomalies/sample/:id: the issue's text, to download when it could not be opened (RF-LP-02, RNF-31).
export interface ParserSample {
  text: string;
}
