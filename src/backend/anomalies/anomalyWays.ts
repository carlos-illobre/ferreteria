// RF-AN-02: what each one-tap way does besides marking the anomaly reviewed, by the label of the way chosen. The
// ones not here only mark it reviewed («Quedarse con lo contado», «Dejar el del pedido»).
import type { Transaction } from "kysely";
import * as v from "valibot";
import { ApiError } from "@backend/app/apiError";
import type { Database } from "@backend/db/schema";
import type { AnomalyType } from "@shared/anomalies/types";
import { askRecount } from "./askRecount";
import { parsed } from "./anomalyLook";
import { discardSheet } from "./discardSheet";
import { keepInvoicePrice } from "./keepInvoicePrice";
import { DISCARD } from "./listLooks";
import { linkProvisional } from "./linkProvisional";
import { sheetIdSchema } from "./pendingSheet";
import { invoiceCostSchema, USE_INVOICE } from "./purchaseLooks";
import { CHOOSE, countSchema, LINK, provisionalSchema, RECOUNT } from "./stockLooks";

export type Open = {
  id: string;
  type: AnomalyType;
  data: unknown;
  subject: string;
  origin_id: string | null;
};

// What the transaction leaves to do after it commits.
export interface Done {
  version?: number;
  file?: string | null;
}

export interface Way {
  anomaly: Open;
  userId: string;
  now: Date;
  // «Elegir otro»: the product picked in the product finder.
  productId?: string | undefined;
}

type Apply = (trx: Transaction<Database>, way: Way) => Promise<Done>;

// RF-CO-08: the provisional product joins the suggested one, or the one picked. Both ways are only offered with
// the facts (stockLooks), and «Vincular con el sugerido» only with a suggested product.
const link =
  (pick: (suggestedId: string | null | undefined, way: Way) => string): Apply =>
  async (trx, way) => {
    const { productId, suggestedId } = v.parse(provisionalSchema, way.anomaly.data);
    const { userId, now } = way;
    const listedId = pick(suggestedId, way);
    return { version: await linkProvisional(trx, { productId, listedId, userId, now }) };
  };

const suggested = (suggestedId: string | null | undefined): string => suggestedId as string;

const picked = (_suggested: unknown, { productId }: Way): string => {
  if (!productId) throw new ApiError(400, "product_required", "«Elegir otro» needs the product picked.");
  return productId;
};

const discard: Apply = async (trx, { anomaly }) => {
  const sheet = parsed(sheetIdSchema, anomaly.data);
  return sheet ? { file: await discardSheet(trx, sheet.sheetId) } : {};
};

const useInvoice: Apply = async (trx, { anomaly, now }) => {
  const facts = parsed(invoiceCostSchema, anomaly.data);
  return facts ? { version: await keepInvoicePrice(trx, { ...facts, now }) } : {};
};

const recount: Apply = async (trx, { anomaly, now }) => {
  const facts = parsed(countSchema, anomaly.data);
  if (facts) await askRecount(trx, facts.productId, now);
  return {};
};

export const anomalyWays: Record<string, Apply> = {
  [LINK]: link(suggested),
  [CHOOSE]: link(picked),
  [DISCARD]: discard,
  [USE_INVOICE]: useInvoice,
  [RECOUNT]: recount,
};
