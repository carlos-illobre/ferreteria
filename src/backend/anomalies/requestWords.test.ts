// CU-03, RF-AN-05, RF-AU-11: every route the server has and every work it does by itself reads in plain words in
// Anomalías; one that no longer exists still reads as something.
import { expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";
import { requestWords } from "./requestWords";

const unknown = requestWords("POST /api/gone/away");

it("RF-AN-05 RF-AU-11: every route has its words (a new one gets its line in requestWords.ts)", async () => {
  const { app } = await testApp();
  const routes = app.routes
    .filter(({ method, path }) => method !== "ALL" && path.startsWith("/api/") && path !== "/api/health")
    .map(({ method, path }) => `${method} ${path}`);
  expect(routes.length).toBeGreaterThan(100);
  expect(routes.filter((route) => requestWords(route) === unknown)).toEqual([]);
});

it.each([
  ["POST /api/sell/charge", "cobrar una venta"],
  ["GET /api/orders/order/:id", "abrir Pedidos"],
  ["POST /api/login/fingerprint/save", "entrar o confirmar quién es"],
  ["tarea del día: lateOrders", "hacer las tareas del día"],
  ["tarea al arrancar: lists", "arrancar la aplicación"],
  ["lectura de documentos: invoice", "leer una foto"],
  ["copias de seguridad", "hacer una copia de seguridad"],
  ["canal de eventos", "avisar a las pantallas abiertas"],
  ["GET /api/*", "hacer un pedido a la aplicación"],
])("RF-AN-05: «%s» is «%s»", (where, words) => {
  expect(requestWords(where)).toBe(words);
});
