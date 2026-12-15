import type { DeliveryNote } from "@shared/receive/types";

const base = { provisionalName: null, unitsPerPack: 1 };

// The delivery note of ERPA for order P-0042: only ERPA products; one came short, one at another
// price, one by the box and one that is in no list (docs/ux/maqueta/desktop/receive LINES).
export const erpaDeliveryNote: DeliveryNote = {
  supplier: "ERPA",
  number: "0003-00012457",
  date: "2026-12-09",
  takenAt: "09/12, 11:05",
  invoice: { number: "A 0004-00018560", total: 356200, dueDate: "2026-12-26" },
  lines: [
    {
      ...base,
      productId: "p3",
      readText: 'LLAVE AJUST. PROF 6" 700',
      shortName: "llave",
      isFeminine: true,
      quantity: 5,
      price: 8478.09,
      orderedQuantity: 6,
      orderPrice: 8478.09,
    },
    {
      ...base,
      productId: "p4",
      readText: "SUPRABOND TRANSP 100ML EST",
      shortName: "Suprabond",
      isFeminine: false,
      quantity: 12,
      price: 7128,
      orderedQuantity: 12,
      orderPrice: 6659.91,
    },
    {
      ...base,
      productId: "p2",
      readText: "CINTA AISL 1550 AZ 20M CJ X10",
      shortName: "cinta",
      isFeminine: true,
      quantity: 2,
      unitsPerPack: 10,
      price: 17910,
      orderedQuantity: 2,
      orderPrice: 17910,
    },
    {
      ...base,
      productId: null,
      readText: 'PINZA PICO LORO 10" B…',
      provisionalName: 'Pinza pico de loro 10"',
      shortName: "pinza",
      isFeminine: true,
      quantity: 2,
      price: 11850,
      orderedQuantity: 0,
      orderPrice: null,
    },
  ],
};
