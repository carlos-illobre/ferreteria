// CU-10 RF-VE-08
import { useState } from "preact/hooks";
import { OTHER_REASON, reasonText } from "@domain/ReasonPicker/reasonText";
import { returnQuantity } from "@shared/sales/returnQuantity";
import type { DaySale } from "@shared/sales/types";
import type { ReasonKind } from "./createSales";
import { saleReasons } from "./saleReasons";
import { useSales } from "./useSales";

export interface Reason {
  reason: string;
  other: string;
  back: number[];
  isReady: boolean;
  setReason: (reason: string) => void;
  setOther: (other: string) => void;
  step: (index: number, direction: 1 | -1) => void;
  confirm: () => void;
}

// One product is offered whole; of several, the first one unit (sales.html reason «back»).
const firstBack = ({ items }: DaySale): number[] =>
  items.map((item, index) => (items.length === 1 ? item.quantity : Number(!index)));

// The reason window's state: the reason (written when it is «Otro») and, for a return, how much of
// each product comes back; it is ready when both are given.
export const useReason = (kind: ReasonKind, sale: DaySale): Reason => {
  const sales = useSales();
  const [reason, setReason] = useState(saleReasons[0] as string);
  const [other, setOther] = useState("");
  const [back, setBack] = useState(() => firstBack(sale));
  const step = (index: number, direction: 1 | -1): void => {
    const { quantity: sold, unit } = sale.items[index] ?? { quantity: 0, unit: null };
    const next = returnQuantity({ quantity: back[index] ?? 0, sold, unit, direction }, sales.data.unitSteps);
    setBack(back.map((quantity, at) => (at === index ? next : quantity)));
  };
  // A chip's reason goes in lowercase inside the void's note («Motivo: «se cobró mal»»).
  const why = reasonText(reason, other);
  const confirm = (): void => {
    sales.layer.value = null;
    if (kind === "return") return sales.registerReturn();
    sales.voidSale(sale.id, reason === OTHER_REASON ? why : why.toLowerCase());
  };
  const hasItems = kind === "void" || back.some((quantity) => quantity > 0);
  return {
    ...{ reason, other, back, setReason, setOther, step, confirm },
    isReady: why !== "" && hasItems,
  };
};
