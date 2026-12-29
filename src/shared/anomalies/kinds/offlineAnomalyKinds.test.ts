// RF-AN-03, RF-AN-04 (ADR-0060 §5): the anomalies of what was sold without internet: who sees them, how they repeat and how
// each one reads.
import { expect, it } from "vitest";
import * as v from "valibot";
import type { AnomalyKindDeclaration } from "@modules/anomalies/shared/types";
import { offlineAnomalyKinds as kinds } from "./offlineAnomalyKinds";

const total = { surcharge: 0, surchargeToday: 0, isExplained: true };

it.each<[AnomalyKindDeclaration, [repeat: string, data: unknown, text: string]]>([
  [
    kinds.offlineForReview,
    ["once", { reviewId: "r", reasons: ["x"], doneAt: "x", facts: [] }, "No se pudo registrar sola"],
  ],
  [kinds.offlineLate, ["count", { day: "2026-12-16", isCashClosed: true }, "La caja ya estaba cerrada"]],
  [kinds.offlineLate, ["count", { day: "2026-12-16", isCashClosed: false }, "Son de otro día"]],
  [kinds.offlineTime, ["count", { day: "2026-12-16" }, "La hora es la que dijo el dispositivo"]],
  [
    kinds.offlineTotal,
    ["once", { ...total, charged: 900, expected: 1000 }, "Se cobró $ 900, hoy sería $ 1.000"],
  ],
  [kinds.offlineMissing, ["once", { missing: 2 }, "No llegaron: 2"]],
  [kinds.offlineMissing, ["once", { missing: null }, "No llegaron todas"]],
])("RF-AN-03: $id", (kind, [repeat, data, text]) => {
  expect(kind.text(v.parse(kind.data, data))).toBe(text);
  expect([kind.seeWith, kind.reviewWith, kind.repeat]).toEqual([
    "anomalies.view",
    "anomalies.resolve",
    repeat,
  ]);
});
