// Clientes y cuenta corriente (CU-14, RF-CC-01..07, RF-VE-04; ADR-0028): the list, one account, what each customer
// owes (for Vender), a logo, and each action: add a customer (and take it away with «Deshacer»), change its
// details, block it and charge its account.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { saveFile } from "@backend/app/saveFile";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  blockCustomerSchema,
  chargeAccountSchema,
  customerSchema,
  removeCustomerSchema,
  saveCustomerSchema,
} from "@shared/customers/schemas";
import { addCustomer } from "./addCustomer";
import { blockCustomer } from "./blockCustomer";
import { chargeAccount } from "./chargeAccount";
import { customerDebts } from "./customerDebts";
import { customerScreen } from "./customerScreen";
import { customersScreen } from "./customersScreen";
import { removeCustomer } from "./removeCustomer";
import { saveCustomer } from "./saveCustomer";

export const routes = new Hono<AppEnv>()
  .get("/customers", allow("customers.view"), async (c) =>
    c.json(await customersScreen(c.var.db, c.var.clock())),
  )
  .get("/customer/:id", allow("customers.view"), async (c) =>
    c.json(await customerScreen(c.var.db, c.var.clock(), c.req.param("id"))),
  )
  .get("/debts", allow("sell.charge"), async (c) => c.json(await customerDebts(c.var.db, c.var.clock())))
  // ADR-0026 §1: the logo, already shrunk to WebP on the device; the customer then names it.
  .post("/logo", allow("customers.edit"), async (c) => c.json({ file: await saveFile(c, ["webp"]) }))
  .post("/add", allow("customers.edit"), audit("customers.added", { edits: ["customer"] }), async (c) =>
    c.json(await addCustomer(c, await validBody(c, customerSchema))),
  )
  .post("/remove", allow("customers.edit"), audit("customers.removed", { edits: ["customer"] }), async (c) =>
    c.json(await removeCustomer(c, await validBody(c, removeCustomerSchema))),
  )
  .post("/save", allow("customers.edit"), audit("customers.changed", { edits: ["customer"] }), async (c) =>
    c.json(await saveCustomer(c, await validBody(c, saveCustomerSchema))),
  )
  .post("/block", allow("customers.edit"), audit("customers.blocked", { edits: ["customer"] }), async (c) =>
    c.json(await blockCustomer(c, await validBody(c, blockCustomerSchema))),
  )
  .post(
    "/charge",
    allow("customers.charge"),
    audit("customers.charged", { edits: ["account_payment"] }),
    async (c) => c.json(await chargeAccount(c, await validBody(c, chargeAccountSchema))),
  );
