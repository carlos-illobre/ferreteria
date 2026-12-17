// Pedidos (CU-12, RF-CO-01, RF-CO-05, RF-CO-06, RF-LP-15, RF-LP-16, RF-IN-07; ADR-0028): the board, one order, and
// each action: start an order, put a draft together, send it, change its state and take a new draft away.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@backend/app/validBody";
import {
  deleteOrderSchema,
  newOrderSchema,
  saveDraftSchema,
  saveStatusSchema,
  sendOrderSchema,
} from "@shared/orders/schemas";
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
  .post("/new", async (c) => c.json(await newOrder(c, await validBody(c, newOrderSchema))))
  .post("/draft", async (c) => c.json(await saveDraft(c, await validBody(c, saveDraftSchema))))
  .post("/send", async (c) => c.json(await sendOrder(c, await validBody(c, sendOrderSchema))))
  .post("/status", async (c) => c.json(await saveStatus(c, await validBody(c, saveStatusSchema))))
  .post("/delete", async (c) => c.json(await deleteOrder(c, await validBody(c, deleteOrderSchema))));
