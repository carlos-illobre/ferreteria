// CU-03, RF-AN-02, RF-LP-04: how a reviewed one says it («Revisada el martes» and its comment) and one that closed
// by itself («Se cerró sola»), on the shop's calendar (ADR-0023 §5).
import { businessDay } from "@backend/app/businessDay";
import type { AnomalyReview, AnomalyType } from "@shared/anomalies/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";

export interface ReviewFacts {
  type: AnomalyType;
  reviewedAt: string | null;
  reviewComment: string | null;
  closedAt: string | null;
}

const reviewedLabel = (day: string, today: string): string => {
  const ago = daysBetween(day, today);
  if (ago === 0) return "Revisada hoy";
  if (ago === 1) return "Revisada ayer";
  return `Revisada el ${ago < 7 ? weekdayName(day).toLowerCase() : dayMonth(day)}`;
};

const closedTexts: Partial<Record<AnomalyType, (on: string) => string>> = {
  sheetWithoutParser: (on) => `El lector nuevo importó la planilla el ${on}.`,
  lateOrder: (on) => `El pedido se recibió o se canceló el ${on}.`,
};

// «25/11»: the day it closed by itself; null while it is open.
export const closedOn = (closedAt: string | null): string | null =>
  closedAt ? dayMonth(businessDay(new Date(closedAt))) : null;

const closedReview = (row: ReviewFacts): AnomalyReview | null => {
  const on = closedOn(row.closedAt);
  const text = closedTexts[row.type] ?? ((day: string) => `Se resolvió sola el ${day}.`);
  return on ? { label: "Se cerró sola", comment: text(on) } : null;
};

export const reviewOf = (row: ReviewFacts, now: Date): AnomalyReview | null =>
  row.reviewedAt
    ? {
        label: reviewedLabel(businessDay(new Date(row.reviewedAt)), businessDay(now)),
        comment: row.reviewComment ?? "",
      }
    : closedReview(row);
