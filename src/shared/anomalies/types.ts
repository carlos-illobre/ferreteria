// An anomaly as the backend registers it (CU-03, RF-AN-01..03).
import type { InferOutput } from "valibot";
import type { ParserRequest } from "../lists/types";
import type { anomalyKindsById } from "./anomalyCatalog";
import type { askParserSchema, resolveAnomalySchema } from "./schemas";

// The chip it is filtered by: a price, a sheet, the stock, a provisional product, the cash, an order or the photos
// for the AI test; and the kinds of other permissions (RF-AN-03, RF-AN-04): security, the backups and the app's errors.
export type AnomalyKind =
  | "price"
  | "parser"
  | "count"
  | "provisional"
  | "cash"
  | "order"
  | "photos"
  | "security"
  | "backup"
  | "error";

// Every anomaly Ferrebress's use cases register (RF-AN-03), as its catalog declares it (one file per area in kinds/;
// the errors and security ones are the anomalies module's, which opens them itself), and
// what each one stores (anomaly.data): Anomalías reads it with the same schema.
export type AnomalyType = keyof typeof anomalyKindsById;

export type AnomalyData<T extends AnomalyType> = InferOutput<(typeof anomalyKindsById)[T]["data"]>;

// An anomaly's type with its data: what a use case opens.
export type TypedAnomaly = { [T in AnomalyType]: { type: T; data: AnomalyData<T> } }[AnomalyType];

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

// What the anomaly shows to decide: two values side by side, an unread sheet, a suggested product, the examples
// for the AI test, or what is known of an error, a suspicious request or a backup (RF-AN-03, RF-AN-05): what it
// means in words, its facts and, for an error, where in the code it failed, for whoever fixes the app.
export type AnomalyDetail =
  | { type: "compare"; expected: ComparedValue; found: ComparedValue; note?: string }
  | { type: "facts"; note: string; facts: [string, string][]; code?: string[] }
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
  // The app path of the operation it comes from; "" when there is none to open (an error, a suspicious request).
  origin: string;
  review: AnomalyReview | null;
  // RF-AN-06: a kind that repeats, when it happened more than once: how many times and the last one («hoy 10:05»).
  repeats?: AnomalyRepeats;
  // RF-AN-04 RF-US-29: how this person reviews it, when not as always: after confirming who acts («confirm»: its
  // kind's permission to review is exclusive), or not at all («none»: they see it without the permission to review).
  reviewMode?: "confirm" | "none";
}

export interface AnomalyRepeats {
  times: number;
  last: string;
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
