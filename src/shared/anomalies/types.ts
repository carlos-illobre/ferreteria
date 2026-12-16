// What Anomalías exchanges with the backend (CU-03, RF-AN-01..03).
import type { ParserRequest } from "../lists/types";

// An anomaly as the backend registers it (CU-03, RF-AN-01..03).
export type AnomalyKind = "price" | "parser" | "count" | "provisional" | "cash";

// What the anomaly shows to decide: two values side by side, an unread sheet, or a suggested product.
export type AnomalyDetail =
  | { type: "compare"; expected: [string, string]; found: [string, string]; note?: string }
  | { type: "parser"; note: string; facts: [string, string][]; request?: ParserRequest }
  | { type: "match"; note: string; name: string; detail: string };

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
  // The two ways to resolve it: the suggested one and the other.
  fix: string;
  alt: string;
  // The app path of the operation it comes from.
  origin: string;
  review: AnomalyReview | null;
}
