// RF-GE-10: what an example's answer says, in words, for the owner to check it against its photo before the AI test:
// one row per field and per line, as the screens write amounts and days; «Sin cargar» for what was left empty.
import type { DocumentKind } from "@shared/reading/types";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import type { DocumentOf } from "./documentSchemas";

type Facts = [string, string][];

const EMPTY = "Sin cargar";
const text = (value: string | null): string => value?.trim() || EMPTY;
const money = (value: number | null): string => (value === null ? EMPTY : formatMoney(value));
const day = (iso: string | null): string => (iso ? dayMonthYear(iso) : EMPTY);
const quantity = (value: number | null): string => (value === null ? "?" : String(value).replace(".", ","));
const joined = (parts: (string | null | false)[]): string => parts.filter(Boolean).join(" · ");
const lines = (rows: string[]): Facts => rows.map((row, at) => [`Renglón ${at + 1}`, row]);

const deliveryNote = (note: DocumentOf<"deliveryNote">): Facts => [
  ["Proveedor", text(note.supplier)],
  ["Número", text(note.number)],
  ["Fecha", day(note.date)],
  ...lines(
    note.lines.map((line) =>
      joined([
        `${quantity(line.quantity)} × ${text(line.text)}`,
        line.code && `código ${line.code}`,
        money(line.price),
      ]),
    ),
  ),
  ...(note.invoice
    ? ([
        [
          "Factura",
          joined([
            text(note.invoice.number),
            money(note.invoice.total),
            `vence ${day(note.invoice.dueDate)}`,
          ]),
        ],
      ] as Facts)
    : []),
];

const invoice = (read: DocumentOf<"invoice">): Facts => [
  ["Proveedor", text(read.supplier)],
  ["Número", text(read.number)],
  ["Total", money(read.total)],
  ["Vence", day(read.dueDate)],
];

const notebook = (page: DocumentOf<"notebook">): Facts => [
  ["Día", day(page.day)],
  ...lines(
    page.lines.map((line) =>
      joined([
        `${quantity(line.quantity)} × ${text(line.product)}`,
        money(line.price),
        line.paymentMethod && paymentMethodNames[line.paymentMethod],
        line.customer,
      ]),
    ),
  ),
];

const receipt = (read: DocumentOf<"receipt">): Facts => [
  ["Qué fue", text(read.name)],
  ["Categoría", text(read.category)],
  ["Monto", money(read.amount)],
  ["Se pagó el", day(read.paidOn)],
];

export const exampleFacts: { [K in DocumentKind]: (answer: DocumentOf<K>) => Facts } = {
  deliveryNote,
  invoice,
  notebook,
  receipt,
};
