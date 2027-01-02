// Pedidos (CU-12, RF-CO-01, RF-CO-05, RF-CO-06, RF-LP-15, RF-LP-16, RF-IN-07; ADR-0028): the board, one order, how
// many wait for their goods (the menu's badge), and each action: start an order, add a product from the catalog to
// its supplier's draft, put a draft together, send it, correct its discounts, change its state and take a new draft away.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  addToDraftSchema,
  correctDiscountsSchema,
  deleteOrderSchema,
  newOrderSchema,
  saveDraftSchema,
  saveStatusSchema,
  sendOrderSchema,
} from "@shared/orders/schemas";
import { addToDraft } from "./addToDraft";
import { awaitingOrders } from "./awaitingOrders";
import { correctDiscounts } from "./correctDiscounts";
import { deleteOrder } from "./deleteOrder";
import { newOrder } from "./newOrder";
import { orderScreen } from "./orderScreen";
import { ordersScreen } from "./ordersScreen";
import { saveDraft } from "./saveDraft";
import { saveStatus } from "./saveStatus";
import { sendOrder } from "./sendOrder";

// A draft put together changes its lines by hand too (ADR-0050 §3).
const orderEdits = ["purchase_order", "purchase_order_line"];

export const routes = new Hono<AppEnv>()
  .get("/orders", allow("orders.manage"), async (c) => c.json(await ordersScreen(c)))
  .get("/order/:id", allow("orders.manage"), async (c) => c.json(await orderScreen(c, c.req.param("id"))))
  .get("/awaiting", allow.anyOf("orders.manage", "receive.save"), async (c) =>
    c.json(await awaitingOrders(c.var.db)),
  )
  .post("/new", allow("orders.manage"), audit("orders.started", { edits: ["purchase_order"] }), async (c) =>
    c.json(await newOrder(c, await validBody(c, newOrderSchema))),
  )
  .post("/add", allow("orders.manage"), audit("orders.productAdded", { edits: orderEdits }), async (c) =>
    c.json(await addToDraft(c, await validBody(c, addToDraftSchema))),
  )
  .post("/draft", allow("orders.manage"), audit("orders.draftSaved", { edits: orderEdits }), async (c) =>
    c.json(await saveDraft(c, await validBody(c, saveDraftSchema))),
  )
  .post("/send", allow("orders.manage"), audit("orders.sent", { edits: ["purchase_order"] }), async (c) =>
    c.json(await sendOrder(c, await validBody(c, sendOrderSchema))),
  )
  .post(
    "/discounts",
    allow("orders.manage"),
    audit("orders.discountsCorrected", { edits: orderEdits }),
    async (c) => c.json(await correctDiscounts(c, await validBody(c, correctDiscountsSchema))),
  )
  .post(
    "/status",
    allow("orders.manage"),
    audit("orders.statusChanged", { edits: ["purchase_order"] }),
    async (c) => c.json(await saveStatus(c, await validBody(c, saveStatusSchema))),
  )
  .post(
    "/delete",
    allow("orders.manage"),
    audit("orders.deleted", { edits: ["purchase_order"] }),
    async (c) => c.json(await deleteOrder(c, await validBody(c, deleteOrderSchema))),
  );
