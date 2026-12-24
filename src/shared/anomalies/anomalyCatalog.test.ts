// The catalog of Ferrebress's anomaly kinds (RF-AN-03; ADR-0052 §1, §2 and §9, step 2): the 19 kinds of the MVP,
// each under its own id, seen with anomalies.view and reviewed with anomalies.resolve, once per case; and how each
// one reads from what its use case stores.
import { describe, expect, it } from "vitest";
import * as v from "valibot";
import {
  anomalyCatalog,
  anomalyKindsById,
  anomalyReviewers,
  anomalySeerOf,
  anomalySeers,
} from "./anomalyCatalog";
import type { AnomalyData, AnomalyType } from "./types";

const samples: { [T in AnomalyType]: [data: AnomalyData<T>, text: string] } = {
  auditChainBroken: [{ seq: 18240, at: null }, "Desde la entrada 18240 de Actividad"],
  sheetWithoutParser: [{ sheetId: "s1", sheets: [{ name: "Hoja1", rows: 2 }] }, "Hojas: 1"],
  sheetTwoParsers: [
    { sheetId: "s1", sheets: [], parserIds: ["erpa", "ixnova"] },
    "La reconocen: erpa, ixnova",
  ],
  vatAnswerChanged: [
    { parserId: "erpa", before: "Con IVA", now: "Sin IVA" },
    "Antes: Con IVA. Ahora: Sin IVA",
  ],
  costRise: [{ averageChangeE2: 1250 }, "Sube 12.5 % en promedio"],
  unreadRows: [{ unreadRows: 40, rows: 100 }, "40 de 100 filas sin leer"],
  lateOrder: [{ supplier: "ERPA", expectedOn: "2026-12-14" }, "ERPA: llegaba el 2026-12-14"],
  receivingDifference: [
    { orderCode: "P-0045", productId: "p1", ordered: 6, received: 5 },
    "P-0045: se pidieron 6, llegaron 5",
  ],
  invoicePrice: [
    {
      productId: "p1",
      supplier: "ERPA",
      orderCode: "P-0045",
      orderPrice: 1000,
      invoiceNumber: "A-12",
      invoicePrice: 1200,
    },
    "A-12: $ 1.200; P-0045: $ 1.000",
  ],
  readingCorrected: [{ receivingId: "r1" }, "Se corrigió lo que se leyó de la foto de un remito"],
  aiExamples: [{ examples: 20 }, "Fotos guardadas: 20"],
  manualPrice: [
    { productId: "p1", manualPrice: 800, suggested: 1000, deviation: -20 },
    "Cobrado $ 800, sugerido $ 1.000",
  ],
  belowCost: [{ productId: "p1", unitPrice: 800, cost: 900 }, "Cobrado $ 800, costo $ 900"],
  priceChangedAtCharge: [
    { productId: "p1", chargedPrice: 1000, newPrice: 1100 },
    "Se cobró $ 1.000, el precio nuevo es $ 1.100",
  ],
  saleVoided: [{ saleId: "v1", kind: "void", reason: "Se cobró dos veces" }, "Se cobró dos veces"],
  paperSale: [{ saleId: "v1", day: "2026-12-15" }, "Del día 2026-12-15"],
  cashDifference: [
    { day: "2026-12-15", expectedCents: 150000, countedCents: 140000 },
    "Esperado $ 1.500, contado $ 1.400",
  ],
  negativeStock: [{ productId: "p1", stockMilli: -2000 }, "Quedan -2"],
  countDifference: [{ productId: "p1", stockMilli: 9000, countedMilli: 7500 }, "Había 9, se contaron 7.5"],
  provisionalProduct: [
    { productId: "p1", suggestedId: "p2", similarity: 80 },
    "Parecido con el sugerido: 80 %",
  ],
};

describe("the anomaly catalog", () => {
  it("RF-AN-03, ADR-0052 §2: the kinds of the MVP and of the activity record, each under its own id", () => {
    expect([...anomalyCatalog.keys()].sort()).toEqual(Object.keys(samples).sort());
    for (const [id, kind] of Object.entries(anomalyKindsById)) expect(kind.id).toBe(id);
  });

  it("ADR-0052 §9, step 2: every kind of the business is seen with anomalies.view and reviewed with anomalies.resolve, once per case", () => {
    for (const kind of [...anomalyCatalog.values()].filter(({ id }) => id !== "auditChainBroken"))
      expect([kind.seeWith, kind.reviewWith, kind.repeat]).toEqual([
        "anomalies.view",
        "anomalies.resolve",
        "once",
      ]);
    expect(anomalySeerOf("lateOrder")).toBe("anomalies.view");
  });

  it("RF-AU-13 RF-AN-04: the record changed outside the app, only with «Anomalías de seguridad», once per entry", () => {
    const { seeWith, reviewWith, repeat } = anomalyKindsById.auditChainBroken;
    expect([seeWith, reviewWith, repeat]).toEqual(["anomalies.security", "anomalies.security", "once"]);
  });

  it("RF-AN-04: Anomalías opens with any permission that sees a kind, also the errors' and security's", () => {
    expect(anomalySeers).toEqual(["anomalies.view", "anomalies.security", "anomalies.errors"]);
    expect(anomalyReviewers).toEqual(["anomalies.resolve", "anomalies.security", "anomalies.errors"]);
  });

  it.each(Object.entries(samples))(
    "ADR-0052 §1: %s reads from the data its use case stores",
    (id, [data, text]) => {
      const kind = anomalyCatalog.get(id);
      expect(kind?.text(v.parse(kind.data, data))).toBe(text);
    },
  );
});
