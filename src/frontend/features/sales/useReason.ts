// CU-10 RF-VE-08
import { useState } from "preact/hooks";
import { OTHER_REASON, reasonText } from "@domain/ReasonPicker/reasonText";
import { returnQuantity } from "@shared/sales/returnQuantity";
import type { DaySale, DaySaleItem, ReturnSale } from "@shared/sales/types";
import type { ReasonKind } from "./createSales";
import { saleReasons } from "./saleReasons";
import { useMoneyBack, type MoneyBack } from "./useMoneyBack";
import { useSales } from "./useSales";

export interface Reason {
  reason: string;
  other: string;
  back: number[];
  // What is given back of what was paid on account.
  money: MoneyBack;
  isReady: boolean;
  setReason: (reason: string) => void;
  setOther: (other: string) => void;
  step: (index: number, direction: 1 | -1) => void;
  confirm: () => void;
}

// One product is offered whole; of several, the first one unit.
const firstBack = ({ items }: DaySale): number[] =>
  items.map((item, index) => (items.length === 1 ? item.quantity : Math.min(item.quantity, Number(!index))));

// RF-VE-08: the lines that come back, each with how much.
const returned = (sale: DaySale, back: number[]): ReturnSale["lines"] =>
  sale.items.flatMap((item, index) => {
    const quantity = back[index] as number;
    return quantity > 0 ? [{ lineId: item.lineId, quantity }] : [];
  });

// Voided (null), nothing is kept.
const hasSome = (back: number[] | null): boolean => !back || back.some((quantity) => quantity > 0);

// The reason window's state: the reason (written when it is «Otro») and, for a return, how much of
// each product comes back; it is ready when both are given and what is given back is known.
export const useReason = (kind: ReasonKind, sale: DaySale): Reason => {
  const sales = useSales();
  const [reason, setReason] = useState(saleReasons[0] as string);
  const [other, setOther] = useState("");
  const [back, setBack] = useState(() => firstBack(sale));
  const comesBack = kind === "void" ? null : back;
  const money = useMoneyBack(sale, comesBack);
  const step = (index: number, direction: 1 | -1): void => {
    const { quantity: sold, unit } = sale.items[index] as DaySaleItem;
    const next = returnQuantity(
      { quantity: back[index] as number, sold, unit, direction },
      sales.data.unitSteps,
    );
    setBack(back.map((quantity, at) => (at === index ? next : quantity)));
  };
  // A chip's reason goes in lowercase inside the void's note («Motivo: «se cobró mal»»).
  const why = reasonText(reason, other);
  const said = reason === OTHER_REASON ? why : why.toLowerCase();
  const confirm = (): void => {
    sales.layer.value = null;
    if (comesBack)
      return sales.registerReturn({ saleId: sale.id, reason: said, lines: returned(sale, comesBack) });
    sales.voidSale(sale, said, money.parts);
  };
  return {
    ...{ reason, other, back, money, setReason, setOther, step, confirm },
    isReady: why !== "" && hasSome(comesBack) && !money.isLoading,
  };
};
