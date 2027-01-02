// The catalog of Ferrebress's anomaly kinds (RF-AN-03; ADR-0052 §1, §2 and §9, step 2): the 16 kinds of the MVP that stay,
// each under its own id, seen with anomalies.view and reviewed with anomalies.resolve, once per case; and how each
// one reads from what its use case stores.
import { describe, expect, it } from "vitest";
import * as v from "valibot";
import { genericKindIds } from "@modules/anomalies/shared/genericKinds";
import { seersOf } from "@modules/anomalies/shared/visibleKinds";
import { anomalyCatalog, anomalyKindsById, anomalyReviewers, anomalySeerOf } from "./anomalyCatalog";
import { anomalySeers } from "./anomalySeers";
import { backupAnomalyKinds } from "../backup/backupAnomalyKinds";
import { cashAnomalyKinds } from "./kinds/cashAnomalyKinds";
import { offlineAnomalyKinds } from "./kinds/offlineAnomalyKinds";
import type { AnomalyData, AnomalyType } from "./types";

// The copies' own: shared/backup/backupAnomalyKinds.test.ts; the ones without internet and the cash register's that moves by
// itself: kinds/.
const testedApart = { ...backupAnomalyKinds, ...offlineAnomalyKinds, ...cashAnomalyKinds };
type TestedApart = keyof typeof testedApart;

const samples: { [T in Exclude<AnomalyType, TestedApart>]: [data: AnomalyData<T>, text: string] } = {
  auditUnwritten: [{ requests: [{ where: "POST /api/sell/charge", times: 2 }] }, "POST /api/sell/charge (2)"],
  auditFlood: [
    {
      requests: [
        { where: "a", times: 1 },
        { where: "b", times: 3 },
      ],
    },
    "a (1), b (3)",
  ],
  auditChainBroken: [{ seq: 18240, at: null }, "Desde la entrada 18240 de Actividad"],
  mailCut: [{}, "No salen correos hasta conectar el Gmail del negocio de nuevo"],
  keyExpiring: [
    { secret: "githubIssuesToken", day: "2027-01-29", isPast: false },
    "Vence la clave de GitHub de los pedidos de lectores: 29/01/2027",
  ],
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
  priceDoubted: [
    { productId: "p1", supplier: "ERPA", priceE4: 200_000, sheet: "Lista", row: 214, note: null },
    "ERPA, fila 214",
  ],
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
  manualPrice: [
    { productId: "p1", manualPrice: 800, suggested: 1000, deviation: -20 },
    "Cobrado $ 800, sugerido $ 1.000",
  ],
  belowCost: [{ productId: "p1", unitPrice: 800, cost: 900 }, "Cobrado $ 800, costo $ 900"],
  supplierDiscount: [{ productId: "p1", discount: 60, usual: 10 }, "Se usó 60 %, el habitual es 10 %"],
  priceChangedAtCharge: [
    { productId: "p1", chargedPrice: 1000, newPrice: 1100 },
    "Se cobró $ 1.000, el precio nuevo es $ 1.100",
  ],
  cashDifference: [
    { day: "2026-12-15", expectedCents: 150000, countedCents: 140000 },
    "Esperado $ 1.500, contado $ 1.400",
  ],
  receiptUnissued: [{ month: "2026-12" }, "El de diciembre de 2026 está aprobado"],
  negativeStock: [{ productId: "p1", stockMilli: -2000 }, "Quedan -2"],
  countDifference: [{ productId: "p1", stockMilli: 9000, countedMilli: 7500 }, "Había 9, se contaron 7.5"],
  provisionalProduct: [
    { productId: "p1", suggestedId: "p2", similarity: 80 },
    "Parecido con el sugerido: 80 %",
  ],
};

describe("the anomaly catalog", () => {
  it("RF-LP-24: a price in doubt of a product whose row nobody knows says only whose it is", () => {
    const data = { productId: "p1", supplier: "ERPA", priceE4: null, sheet: null, row: null, note: null };
    expect(anomalyKindsById.priceDoubted.text(data)).toBe("ERPA");
  });

  it("RF-AN-03, ADR-0052 §2: the 16 kinds of the MVP that stay, the copies' and the ones without internet, each under its own id", () => {
    const ids = [...Object.keys(samples), ...Object.keys(testedApart)];
    expect(Object.keys(anomalyKindsById).sort()).toEqual(ids.sort());
    for (const [id, kind] of Object.entries(anomalyKindsById)) expect(kind.id).toBe(id);
  });

  it("RF-AN-03 RF-AN-04: the unexpected errors and security, each with its own permission, counted", () => {
    const { serverError, screenError, suspiciousRequest, reportFlood } = genericKindIds;
    const generic = [...anomalyCatalog.values()].filter(({ id }) => !(id in anomalyKindsById));
    expect(generic.map(({ id, seeWith, reviewWith, repeat }) => [id, seeWith, reviewWith, repeat])).toEqual([
      [serverError, "anomalies.errors", "anomalies.errors", "count"],
      [screenError, "anomalies.errors", "anomalies.errors", "count"],
      [suspiciousRequest, "anomalies.security", "anomalies.security", "count"],
      [reportFlood, "anomalies.security", "anomalies.security", "count"],
    ]);
  });

  it("RF-AN-04: every kind of the business is seen with anomalies.view and reviewed with anomalies.resolve, once per case", () => {
    for (const kind of Object.values(anomalyKindsById).filter(
      ({ id, seeWith }) =>
        id in samples && !seeWith.endsWith(".security") && !/^(payroll|secrets)\./.test(seeWith),
    ))
      expect([kind.seeWith, kind.reviewWith, kind.repeat]).toEqual([
        "anomalies.view",
        "anomalies.resolve",
        "once",
      ]);
    expect(anomalySeerOf("lateOrder")).toBe("anomalies.view");
    // RF-RS-45: nothing of salaries with the permissions of the business.
    expect(anomalySeerOf("receiptUnissued")).toBe("payroll.manage");
  });

  it("RF-AU-13 RF-AN-04: what is wrong with the record, only with «Anomalías de seguridad»: changed outside the app, once per entry", () => {
    const { auditChainBroken, auditUnwritten, auditFlood } = anomalyKindsById;
    const how = [auditChainBroken, auditUnwritten, auditFlood].map((kind) => [
      kind.seeWith,
      kind.reviewWith,
      kind.repeat,
    ]);
    const security = ["anomalies.security", "anomalies.security"];
    expect(how).toEqual([
      [...security, "once"],
      [...security, "count"],
      [...security, "count"],
    ]);
  });

  it("RF-AN-04: Anomalías opens with any permission that sees a kind, also the copies', the errors', security's and the keys'", () => {
    expect(anomalySeers).toEqual(seersOf(anomalyCatalog));
    expect(anomalyReviewers).toEqual([
      "anomalies.resolve",
      "payroll.manage",
      "backups.settings",
      "anomalies.security",
      "secrets.manage",
      "anomalies.errors",
    ]);
  });

  it.each(Object.entries(samples))(
    "ADR-0052 §1: %s reads from the data its use case stores",
    (id, [data, text]) => {
      const kind = anomalyCatalog.get(id);
      expect(kind?.text(v.parse(kind.data, data))).toBe(text);
    },
  );
});
