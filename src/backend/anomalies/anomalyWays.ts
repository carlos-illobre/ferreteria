// RF-AN-02: what each one-tap way does besides marking the anomaly reviewed, by the label of the way chosen. The
// ones not here only mark it reviewed («Quedarse con lo contado», «Dejar el del pedido»). Each one is its own type
// of action in the audit (RF-AU-05), with the product it changed.
import type { Transaction } from "kysely";
import type { AuditTarget } from "@modules/audit/shared/types";
import * as v from "valibot";
import { auditSummary } from "@backend/app/audit";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
import { anomalyKindsById as kinds } from "@shared/anomalies/anomalyCatalog";
import { askRecount } from "./askRecount";
import { parsed } from "./anomalyLook";
import type { ShownKind } from "./anomalyLooks";
import { discardSheet } from "@backend/app/discardSheet";
import { decideOffline } from "./decideOffline";
import { keepInvoicePrice } from "./keepInvoicePrice";
import { DISCARD } from "./listLooks";
import { linkProvisional } from "./linkProvisional";
import { USE_INVOICE } from "./purchaseLooks";
import { RECORD } from "./offlineReviewLook";
import { CHOOSE, LINK, RECOUNT } from "./stockLooks";

export type Open = {
  id: string;
  type: ShownKind;
  data: unknown;
  subject: string;
  origin_id: string | null;
};

// What the transaction leaves to do after it commits.
export interface Done {
  version?: number;
  file?: string | null;
  // When what it recorded was done (RF-SC-19).
  doneAt?: string;
}

export interface Way {
  anomaly: Open;
  userId: string;
  now: Date;
  // «Elegir otro»: the product picked in the product finder.
  productId?: string | undefined;
  // The reasons they had in sight.
  seen?: string[] | undefined;
}

type Apply = (trx: Transaction<Database>, way: Way) => Promise<Done>;

// A product the way changed, for the audit's «Hecho a»: the screen names it as it is today.
const product = (id: string): AuditTarget => ({ kind: "product", id, name: null });

// RF-CO-08: the provisional product joins the suggested one, or the one picked. Both ways are only offered with
// the facts (stockLooks), and «Vincular con el sugerido» only with a suggested product.
const link =
  (pick: (suggestedId: string | null, way: Way) => string): Apply =>
  async (trx, way) => {
    const { productId, suggestedId } = v.parse(kinds.provisionalProduct.data, way.anomaly.data);
    const { userId, now } = way;
    const listedId = pick(suggestedId, way);
    auditSummary({ type: "anomalies.provisionalLinked", targets: [product(productId), product(listedId)] });
    return { version: await linkProvisional(trx, { productId, listedId, userId, now }) };
  };

const suggested = (suggestedId: string | null): string => suggestedId as string;

const picked = (_suggested: unknown, { productId }: Way): string => {
  if (!productId) throw new ApiError(400, "product_required", "«Elegir otro» needs the product picked.");
  return productId;
};

const discard: Apply = async (trx, { anomaly }) => {
  const sheet = parsed(kinds.sheetWithoutParser.data, anomaly.data);
  auditSummary({ type: "anomalies.sheetDiscarded" });
  return sheet ? { file: await discardSheet(trx, sheet.sheetId) } : {};
};

const useInvoice: Apply = async (trx, { anomaly, now }) => {
  const facts = parsed(kinds.invoicePrice.data, anomaly.data);
  auditSummary({ type: "anomalies.invoicePriceKept", targets: facts ? [product(facts.productId)] : [] });
  return facts ? { version: await keepInvoicePrice(trx, { ...facts, now }) } : {};
};

const recount: Apply = async (trx, { anomaly, now }) => {
  const facts = parsed(kinds.countDifference.data, anomaly.data);
  auditSummary({ type: "anomalies.recountAsked", targets: facts ? [product(facts.productId)] : [] });
  if (facts) await askRecount(trx, facts.productId, now);
  return {};
};

const ways: Record<string, Apply> = {
  [LINK]: link(suggested),
  [CHOOSE]: link(picked),
  [DISCARD]: discard,
  [USE_INVOICE]: useInvoice,
  [RECOUNT]: recount,
  // CU-25, RF-SC-16.
  [RECORD]: decideOffline(true),
};

// Whatever is chosen on a sale without internet that is not «Registrar igual», also when it can only be marked, leaves it out:
// none stays undecided behind an anomaly already reviewed.
const others: Partial<Record<ShownKind, Apply>> = { offlineForReview: decideOffline(false) };

export const anomalyWay = ({ type }: Open, label: string): Apply | undefined => ways[label] ?? others[type];
