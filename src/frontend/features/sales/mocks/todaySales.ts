// CU-10
// None has returns yet.
import type { DaySale } from "@shared/sales/types";

type MockSale = Omit<DaySale, "returned" | "inCash" | "seller" | "loadedBy">;

const one = (name: string, quantity = 1): DaySale["items"] => [{ lineId: name, name, quantity, unit: null }];

// The sales of the sample day, newest first.
const sales: MockSale[] = [
  {
    ...{ id: "v9", time: "18:42", summary: "Silicona acética Fixnova A300 · 2 un." },
    ...{ items: one("Silicona acética Fixnova A300", 2), total: 8000, paymentMethod: "cash" },
    ...{ invoiceType: "B", customer: null, voidNote: null },
  },
  {
    ...{ id: "v8", time: "18:05", summary: "Cable unipolar 2,5 mm² · 25 m · y 1 más" },
    items: [
      { lineId: "v8-0", name: "Cable unipolar 2,5 mm² celeste", quantity: 25, unit: "m" },
      { lineId: "v8-1", name: "Cemento de contacto Fixnova 250 cc", quantity: 4, unit: null },
    ],
    ...{ total: 108000, paymentMethod: "account", invoiceType: "A" },
    ...{ customer: "Constructora Los Álamos", voidNote: null },
  },
  {
    ...{
      id: "v7",
      time: "17:31",
      summary: 'Llave ajustable 6" Bulit',
      items: one('Llave ajustable 6" Bulit'),
    },
    ...{ total: 18000, paymentMethod: "debit", invoiceType: "B", customer: null, voidNote: null },
  },
  {
    ...{ id: "v6", time: "16:58", summary: "Disco de corte Norton 115 mm · 10 un." },
    ...{ items: one("Disco de corte Norton 115 mm", 10), total: 70000, paymentMethod: "mp" },
    ...{ invoiceType: "B", customer: null, voidNote: null },
  },
  {
    ...{ id: "v5", time: "16:12", summary: "Cinta aisladora 3M Temflex azul" },
    ...{ items: one("Cinta aisladora 3M Temflex azul"), total: 8000, paymentMethod: "cash" },
    ...{ invoiceType: "B", customer: null },
    voidNote: "Anulada a las 16:20. Motivo: «se cobró dos veces».",
  },
  {
    ...{ id: "v4", time: "15:40", summary: "Cemento de contacto Fixnova 250 cc · 3 un." },
    ...{ items: one("Cemento de contacto Fixnova 250 cc", 3), total: 21000, paymentMethod: "transfer" },
    ...{ invoiceType: "B", customer: "Plomería Ruiz", voidNote: null },
  },
  {
    ...{ id: "v3", time: "11:20", summary: "Tornillos autoperforantes · 130 un." },
    ...{ items: one("Tornillos autoperforantes", 130), total: 26000, paymentMethod: "cash" },
    ...{ invoiceType: "B", customer: null, voidNote: null },
  },
  {
    ...{ id: "v2", time: "10:47", summary: "Silicona acética Fixnova A300 · 6 un." },
    ...{ items: one("Silicona acética Fixnova A300", 6), total: 36000, paymentMethod: "credit" },
    ...{ invoiceType: "B", customer: null, voidNote: null },
  },
  {
    ...{ id: "v1", time: null, summary: 'Pinceleta 2" y lija al agua · 4 un.' },
    ...{ items: one('Pinceleta 2" y lija al agua', 4), total: 12000, paymentMethod: "cash" },
    ...{ invoiceType: "B", customer: null, voidNote: null },
  },
];

export const todaySales: DaySale[] = sales.map((sale) => ({
  ...sale,
  // RF-VE-19: one person sells that day; of the paper one, who loaded it.
  seller: sale.time ? { id: "u1", name: "Usuario de prueba" } : null,
  loadedBy: sale.time ? null : "Usuario de prueba",
  returned: 0,
  inCash: sale.voidNote || sale.paymentMethod === "account" ? 0 : sale.total,
}));
