// Facturas (CU-15, RF-CO-04; ADR-0028, ADR-0034): the screen, reading an invoice's photo, saving an invoice and
// marking one paid.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { accountCap } from "@backend/app/accountCap";
import type { AppEnv } from "@backend/app/appEnv";
import { photoReadings } from "@backend/reading/photoReadings";
import { audit } from "@backend/app/audit";
import { validBody } from "@modules/request-guard/server/validBody";
import { addInvoiceSchema, markPaidSchema } from "@shared/invoices/schemas";
import { addInvoice } from "./addInvoice";
import { invoicesData } from "./invoicesData";
import { markPaid } from "./markPaid";
import { readInvoice } from "./readInvoice";

export const routes = new Hono<AppEnv>()
  .get("/invoices", allow("invoices.manage"), async (c) => c.json(await invoicesData(c.var)))
  .post("/read", allow("invoices.manage"), accountCap(photoReadings), async (c) =>
    c.json(await readInvoice(c)),
  )
  .post(
    "/add",
    allow("invoices.manage"),
    audit("invoices.added", { edits: ["supplier_invoice"] }),
    async (c) => c.json(await addInvoice(c, await validBody(c, addInvoiceSchema))),
  )
  .post(
    "/markPaid",
    allow("invoices.manage"),
    audit("invoices.paid", { edits: ["supplier_invoice"] }),
    async (c) => c.json(await markPaid(c, await validBody(c, markPaidSchema))),
  );
