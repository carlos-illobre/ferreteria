// Tests only (RF-AN-02, RF-CO-09): the wrench's invoice price kept in Anomalías at an instant.
import { expect } from "vitest";
import { openAnomaly } from "@backend/app/openAnomaly";
import { postJson } from "@backend/app/postJson";
import type { DebtShop } from "./debtShopFixtures";
import { ids } from "./sellFixtures";

// «Usar el precio de la factura», as the person answers it in Anomalías.
export const keepInvoice = async ({ app }: DebtShop, invoicePrice: number, at: string): Promise<void> => {
  await openAnomaly(app.db, {
    ...{ type: "invoicePrice", key: at, subject: "Llave", originId: null, userId: null, now: new Date(at) },
    data: {
      ...{ supplier: "ERPA", orderCode: "P-0046", orderPrice: 9420.1, invoiceNumber: "A 0004-00018560" },
      ...{ invoicePrice, productId: ids.wrench },
    },
  });
  const [{ id }] = (await app.db
    .selectFrom("anomaly")
    .select("id")
    .orderBy("created_at", "desc")
    .limit(1)
    .execute()) as [{ id: string }];
  const answer = await app.request("/api/anomalies/resolve", postJson({ id, way: "main", comment: "" }));
  expect(answer.status).toBe(200);
  // As if it had been answered then.
  await app.db
    .updateTable("invoice_cost")
    .set({ created_at: at, day: at.slice(0, 10) })
    .where("product_id", "=", ids.wrench)
    .execute();
};
