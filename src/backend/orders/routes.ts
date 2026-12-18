// Pedidos (CU-12, RF-CO-01, RF-CO-05, RF-CO-06, RF-LP-15, RF-LP-16, RF-IN-07; ADR-0028): the board, one order, how
// many wait for their goods (the menu's badge), and each action: start an order, add a product from the catalog to
// its supplier's draft, put a draft together, send it, change its state and take a new draft away.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import {
  addToDraftSchema,
  deleteOrderSchema,
  newOrderSchema,
  saveDraftSchema,
  saveStatusSchema,
  sendOrderSchema,
} from "@shared/orders/schemas";
import { addToDraft } from "./addToDraft";
import { awaitingOrders } from "./awaitingOrders";
import { deleteOrder } from "./deleteOrder";
import { newOrder } from "./newOrder";
import { orderScreen } from "./orderScreen";
import { ordersScreen } from "./ordersScreen";
import { saveDraft } from "./saveDraft";
import { saveStatus } from "./saveStatus";
import { sendOrder } from "./sendOrder";

export const routes = new Hono<AppEnv>()
  .get("/orders", async (c) => c.json(await ordersScreen(c)))
  .get("/order/:id", async (c) => c.json(await orderScreen(c, c.req.param("id"))))
  .get("/awaiting", async (c) => c.json(await awaitingOrders(c.var.db)))
  .post("/new", async (c) => c.json(await newOrder(c, await validBody(c, newOrderSchema))))
  .post("/add", async (c) => c.json(await addToDraft(c, await validBody(c, addToDraftSchema))))
  .post("/draft", async (c) => c.json(await saveDraft(c, await validBody(c, saveDraftSchema))))
  .post("/send", async (c) => c.json(await sendOrder(c, await validBody(c, sendOrderSchema))))
  .post("/status", async (c) => c.json(await saveStatus(c, await validBody(c, saveStatusSchema))))
  .post("/delete", async (c) => c.json(await deleteOrder(c, await validBody(c, deleteOrderSchema))));
