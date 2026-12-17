// CU-12, CU-13: how the anomalies of an order and of what arrived show (RF-CO-06, RF-CO-07, RF-CO-09, RF-AN-03).
// A price of the invoice other than the order's is resolved in one tap (RF-AN-02); the rest are marked reviewed.
import * as v from "valibot";
import type { AnomalyType } from "@shared/anomalies/types";
import { dayMonth } from "@shared/dates/dayMonth";
import { pesos } from "./anomalyFigures";
import { compare, parsed, reviewOnly, type Look } from "./anomalyLook";

const lateSchema = v.object({ supplier: v.string(), expectedOn: v.string() });
// CU-13 opens it with both prices of the product, without VAT and net of discount.
const invoiceSchema = v.object({
  supplier: v.string(),
  orderCode: v.string(),
  orderPrice: v.number(),
  invoiceNumber: v.string(),
  invoicePrice: v.number(),
});

// RF-CO-09: what «Usar el precio de la factura» keeps: the product's price in the invoice, net of the order's
// discount, in the terms of its list (with VAT when the list has it).
export const invoiceCostSchema = v.object({ productId: v.string(), invoicePrice: v.number() });

export const USE_INVOICE = "Usar el precio de la factura";

const receive = { alt: "Ver la recepción", origin: "/receive" } as const;

const lateOrder: Look = ({ subject, data, originId }) => {
  const facts = parsed(lateSchema, data);
  return reviewOnly({
    kind: "order",
    title: "Pedido atrasado",
    what: facts ? `${subject} · ${facts.supplier} · se esperaba el ${dayMonth(facts.expectedOn)}` : subject,
    alt: "Ver el pedido",
    origin: originId ? `/order/${originId}` : "/orders",
  });
};

const receivingDifference: Look = ({ subject }) =>
  reviewOnly({ kind: "order", title: "Llegó distinto de lo pedido", what: subject, ...receive });

const readingCorrected: Look = ({ subject }) =>
  reviewOnly({ kind: "order", title: "Se corrigió lo leído de una foto", what: subject, ...receive });

const changeNote = (orderPrice: number, invoicePrice: number): string => {
  const change = Math.round((100 * (invoicePrice - orderPrice)) / orderPrice);
  return `${change > 0 ? "Sube" : "Baja"} ${Math.abs(change)} % sobre lo pedido. Puede ser un aumento que todavía no llegó en la lista, o un error de la factura.`;
};

const invoicePrice: Look = ({ subject, data }) => {
  const facts = parsed(invoiceSchema, data);
  return {
    kind: "price",
    title: facts ? `La factura de ${facts.supplier} trae otro precio` : "La factura trae otro precio",
    what: subject,
    detail:
      facts &&
      compare(
        [`En el pedido ${facts.orderCode}`, pesos(facts.orderPrice)],
        [`En la factura ${facts.invoiceNumber}`, pesos(facts.invoicePrice)],
        changeNote(facts.orderPrice, facts.invoicePrice),
      ),
    fix: USE_INVOICE,
    alt: "Dejar el del pedido",
    origin: "/receive",
  };
};

export const purchaseLooks = {
  lateOrder,
  receivingDifference,
  readingCorrected,
  invoicePrice,
} satisfies Partial<Record<AnomalyType, Look>>;
