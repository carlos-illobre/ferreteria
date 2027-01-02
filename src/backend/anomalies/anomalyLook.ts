// CU-03, RF-AN-01..03: how each type of anomaly shows on Anomalías, built from what the use case that opened it
// stored (anomaly.data). Data that does not have the expected shape still shows: its title and what it is about.
import * as v from "valibot";
import type { UncountedCash } from "@backend/app/uncountedCash";
import type { Anomaly, AnomalyDetail, ComparedValue } from "@shared/anomalies/types";
import type { ParserRequest } from "@shared/lists/types";
import type { SaleUnit } from "@shared/sell/types";

// What the anomaly screen needs of a product named in the data.
export interface ProductFacts {
  name: string;
  unit: SaleUnit | null;
  code: string | null;
  supplier: string;
}

export interface LookFacts {
  subject: string;
  data: unknown;
  originId: string | null;
  products: Map<string, ProductFacts>;
  // RF-LP-02: the parser asked for each sheet, by the sheet's id.
  requests: Map<string, ParserRequest>;
  // RF-VE-09: the cash registers that closed by themselves, by day, as they are now.
  cash: Map<string, UncountedCash>;
  // Who did it (their email, or Ferrebress), how many times and on which day («hoy», «el 14/12»): RF-AN-06.
  who: string;
  times: number;
  on: string;
  // «25/11» once it closed by itself; null while open.
  closedOn: string | null;
  // When it was opened.
  at: Date;
  // When it is read, for the instants a look says («Ayer, 10:00»).
  now: Date;
}

export type AnomalyLook = Pick<
  Anomaly,
  "kind" | "title" | "what" | "detail" | "fix" | "alt" | "origin" | "seen"
>;
export type Look = (facts: LookFacts) => AnomalyLook;

// Without a one-tap way it is only marked reviewed, with a comment; the other button goes to the operation.
export const MARK_REVIEWED = "Marcar revisada";

export const reviewOnly = (
  look: Omit<AnomalyLook, "fix" | "detail">,
  detail: AnomalyDetail | null = null,
): AnomalyLook => ({ ...look, fix: MARK_REVIEWED, detail });

export const parsed = <S extends v.GenericSchema>(schema: S, data: unknown): v.InferOutput<S> | null => {
  const result = v.safeParse(schema, data);
  return result.success ? result.output : null;
};

// Amounts go as numbers in pesos (ComparedValue), never as text.
export const compare = (expected: ComparedValue, found: ComparedValue, note?: string): AnomalyDetail => ({
  type: "compare",
  expected,
  found,
  ...(note ? { note } : {}),
});

export const productPath = (productId: string): string => `/product/${productId}`;
