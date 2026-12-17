// CU-12 mocks: the lines of the invented orders.
import { products } from "@domain/mocks/products";
import type { OrderLine } from "@shared/orders/types";
import type { Product } from "@shared/sell/types";
import { productLine } from "../productLine";
import { offers } from "./offers";

const catalogLine = (id: string, quantity: number): OrderLine =>
  productLine(products.find((product) => product.id === id) as Product, quantity, offers[id] ?? null);

// A product only the supplier's list has (no photo: the drawing of its kind).
type ListItem = [name: string, icon: string, code: string, listPrice: number, quantity: number];

const listLine = ([name, icon, code, listPrice, quantity]: ListItem): OrderLine => ({
  ...catalogLine("p2", quantity),
  productId: null,
  name,
  icon,
  code,
  photoUrl: null,
  listPrice,
  offer: null,
});

// The lines of the mock orders, by supplier.
export const linesOf = (supplier: string): OrderLine[] => {
  if (supplier === "3GE")
    return [
      listLine(["Cable unipolar 2,5 mm² celeste", "cable", "CU 2,5 CEL", 1290, 100]),
      listLine(["Toma doble 10 A", "zap", "TD 10", 2840, 8]),
      listLine(["Cinta aisladora 20 m", "circle", "CA 20", 1150, 10]),
    ];
  if (supplier === "IXNOVA")
    return [
      listLine(["Disco de corte Norton 115 mm", "circle", "NDC115", 1462, 25]),
      listLine(["Lija al agua 180", "square", "LA180", 690, 20]),
      listLine(["Silicona neutra 280 ml", "square", "SN280", 4120, 6]),
    ];
  return [
    catalogLine("p3", 6),
    catalogLine("p4", 12),
    catalogLine("p2", 20),
    {
      ...listLine(['Pinza universal 8" aislada 1000 V', "zap", "PZA UN 8 AIS", 12480, 3]),
      offer: { price: 10900, until: "15/12" },
    },
    listLine(["Mecha para concreto widia 8 mm", "ruler", "MCH WD 8", 1890, 10]),
  ];
};
