// CU-10 RF-VE-08
import { useLayoutEffect, useState } from "preact/hooks";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { otherProblems } from "@domain/ReasonPicker/otherProblems";
import { OTHER_REASON, reasonText } from "@domain/ReasonPicker/reasonText";
import { returnQuantity } from "@shared/sales/returnQuantity";
import type { DaySale, DaySaleItem, ReturnSale } from "@shared/sales/types";
import type { Picked, ReasonKind } from "./createSales";
import { saleReasons } from "./saleReasons";
import { useMoneyBack, type MoneyBack } from "./useMoneyBack";
import { useSales } from "./useSales";

export interface Reason {
  reason: string;
  other: string;
  back: number[];
  // What is given back of what was paid on account.
  money: MoneyBack;
  problems: FormProblem[];
  setReason: (reason: string) => void;
  setOther: (other: string) => void;
  step: (index: number, direction: 1 | -1) => void;
  // Sent if what is given back is still what the window says; else the window says the new one and asks again.
  confirm: () => void;
}

// One product is offered whole; of several, the first one unit.
const firstBack = ({ items }: DaySale): number[] =>
  items.map((item, index) => (items.length === 1 ? item.quantity : Math.min(item.quantity, Number(!index))));

// Another device may have returned some since the window was left.
const atMost =
  ({ items }: DaySale) =>
  (quantity: number, index: number): number =>
    Math.min(quantity, (items[index] as DaySaleItem).quantity);

const firstOf = (sale: DaySale): Picked => ({
  reason: saleReasons[0] as string,
  other: "",
  back: firstBack(sale),
  onSeen: () => undefined,
});

// RF-VE-08: the lines that come back, each with how much.
const returned = (sale: DaySale, back: number[]): ReturnSale["lines"] =>
  sale.items.flatMap((item, index) => {
    const quantity = back[index] as number;
    return quantity > 0 ? [{ lineId: item.lineId, quantity }] : [];
  });

// A chip's reason goes in lowercase inside the void's note («Motivo: «se cobró mal»»).
const saidOf = (reason: string, why: string): string => (reason === OTHER_REASON ? why : why.toLowerCase());

// Voided (null), nothing is kept.
const hasSome = (back: number[] | null): boolean => !back || back.some((quantity) => quantity > 0);

export const reasonIds = { items: "return-items", why: "sale-why" };

// The reason window's state: the reason (written when it is «Otro») and, for a return, how much of
// each product comes back.
export const useReason = (kind: ReasonKind, sale: DaySale, picked?: Picked): Reason => {
  const sales = useSales();
  const { onSeen, ...start } = picked ?? firstOf(sale);
  useLayoutEffect(() => onSeen(), []);
  const [reason, setReason] = useState(start.reason);
  const [other, setOther] = useState(start.other);
  const [back, setBack] = useState(() => start.back.map(atMost(sale)));
  const comesBack = kind === "void" ? null : back;
  const money = useMoneyBack(sale, comesBack, Boolean(picked));
  const step = (index: number, direction: 1 | -1): void => {
    const { quantity: sold, unit } = sale.items[index] as DaySaleItem;
    const next = returnQuantity(
      { quantity: back[index] as number, sold, unit, direction },
      sales.data.unitSteps,
    );
    setBack(back.map((quantity, at) => (at === index ? next : quantity)));
  };
  const why = reasonText(reason, other);
  const opened = sales.layer.value;
  // Closed or already sent meanwhile, nothing.
  const send = (): void => {
    if (sales.layer.value !== opened) return;
    sales.layer.value = null;
    const wanted = { sale, reason: saidOf(reason, why), money: money.parts, picked: { reason, other, back } };
    if (comesBack) sales.registerReturn(wanted, returned(sale, comesBack));
    else sales.voidSale(wanted);
  };
  return {
    ...{ reason, other, back, money, setReason, setOther, step },
    confirm: () => void money.isStill().then((isStill) => isStill && send()),
    problems: [
      ...(hasSome(comesBack) ? [] : [{ id: reasonIds.items, name: "elegir qué devuelve" }]),
      ...otherProblems(reasonIds.why, reason, other),
    ],
  };
};
