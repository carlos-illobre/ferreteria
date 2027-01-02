// Ventas del día y caja (CU-10; ADR-0028): the screen and another day's sales (RF-VE-12), void and return
// (RF-VE-08), opening, closing and reopening the cash register (RF-VE-13, RF-VE-09, RNF-08), and the paper sales
// with the notebook page's photo read (RF-VE-05, ADR-0034).
import { Hono } from "hono";
import * as v from "valibot";
import { ApiError } from "@modules/request-guard/server/apiError";
import { allow } from "@backend/app/access";
import { accountCap } from "@backend/app/accountCap";
import type { AppEnv } from "@backend/app/appEnv";
import { photoReadings } from "@backend/reading/photoReadings";
import { audit } from "@backend/app/audit";
import { validBody } from "@modules/request-guard/server/validBody";
import { isoDaySchema } from "@modules/es-ar/shared/isoDaySchema";
import {
  changeOpeningSchema,
  closeCashSchema,
  openCashSchema,
  paperSalesSchema,
  reopenCashSchema,
  returnSaleSchema,
  voidSaleSchema,
} from "@shared/sales/schemas";
import { accountPaid } from "./accountPaid";
import { changeOpening } from "./changeOpening";
import { closeCash } from "./closeCash";
import { openCash } from "./openCash";
import { readNotebook } from "./readNotebook";
import { reopenCash } from "./reopenCash";
import { returnSale } from "./returnSale";
import { salesDay } from "./salesDay";
import { salesScreen } from "./salesScreen";
import { savePaperSales } from "./savePaperSales";
import { voidSale } from "./voidSale";

const dayOf = (date: string | undefined): string => {
  const day = v.safeParse(isoDaySchema, date);
  if (!day.success) throw new ApiError(400, "invalid_day", "The day is missing or is not a date.");
  return day.output;
};

export const routes = new Hono<AppEnv>()
  .get("/sales", allow("sales.view"), async (c) => c.json(await salesScreen(c)))
  .get("/day", allow("sales.view"), async (c) =>
    c.json(await salesDay(c.var.db, c.var.clock(), dayOf(c.req.query("date")))),
  )
  .get("/accountPaid", allow("sales.void"), async (c) =>
    c.json(await accountPaid(c.var.db, c.req.query("saleId") ?? "")),
  )
  .post(
    "/void",
    allow("sales.void"),
    audit("sales.voided", { edits: ["sale", "account_refund"] }),
    async (c) => c.json(await voidSale(c, await validBody(c, voidSaleSchema))),
  )
  .post(
    "/return",
    allow("sales.void"),
    audit("sales.returned", { edits: ["sale_return", "account_refund"] }),
    async (c) => c.json(await returnSale(c, await validBody(c, returnSaleSchema))),
  )
  .post("/open", allow("cash.manage"), audit("sales.cashOpened", { edits: ["cash_register"] }), async (c) =>
    c.json(await openCash(c, await validBody(c, openCashSchema))),
  )
  .post(
    "/changeOpening",
    allow("cash.manage"),
    audit("sales.cashChangeCorrected", { edits: ["cash_register"] }),
    async (c) => c.json(await changeOpening(c, await validBody(c, changeOpeningSchema))),
  )
  .post(
    "/close",
    allow("cash.manage"),
    audit("sales.cashClosed", { edits: ["cash_register", "cash_count"] }),
    async (c) => c.json(await closeCash(c, await validBody(c, closeCashSchema))),
  )
  .post(
    "/reopen",
    allow("cash.manage"),
    audit("sales.cashReopened", { edits: ["cash_register", "cash_count"] }),
    async (c) => c.json(await reopenCash(c, await validBody(c, reopenCashSchema))),
  )
  .post("/readNotebook", allow("sales.paper"), accountCap(photoReadings), async (c) =>
    c.json(await readNotebook(c)),
  )
  .post(
    "/paper",
    allow("sales.paper"),
    audit("sales.paperSaved", { edits: ["sale", "cash_register"] }),
    async (c) => c.json(await savePaperSales(c, await validBody(c, paperSalesSchema))),
  );
