// CU-10 RF-VE-09 RF-VE-13 RF-US-22
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { Button, useViewport, type IconName } from "@modules/ui-kit/client/ui/index";
import type { SalesDay } from "@shared/sales/types";
import { hasMoves } from "../hasMoves";
import { hasCashButton } from "../hasCashButton";
import type { SalesStore } from "../SalesContext";
import { useSales } from "../useSales";
import styles from "./CashButton.module.css";

interface Look {
  label: string;
  icon: IconName;
  offWhy?: string | null;
  onClick: () => void;
}

const lookOf = (sales: SalesStore, day: SalesDay): Look => {
  const { opening, close } = day;
  if (!opening)
    return {
      label: "Abrir la caja",
      icon: "lock-open",
      onClick: () => (sales.layer.value = { kind: "open" }),
    };
  if (close) return { label: "Ver el cierre", icon: "rotate-ccw", onClick: sales.showClose };
  return {
    label: "Cerrar la caja",
    icon: "lock",
    offWhy: day.sales.length || hasMoves(day) ? null : "Todavía no hubo ventas ni movimientos de plata.",
    onClick: () => (sales.layer.value = { kind: "close" }),
  };
};

interface Frame {
  variant?: "primary";
  class?: string | undefined;
  size: "md" | "lg";
}

const isMain = ({ opening, close }: SalesDay): boolean => !opening || !(canDo("sales.paper") || close);

// Opening it is a main button, as «Cargar ventas en papel» is: with the cash register to open there are two. Closing it, only for
// who has no paper sales; for the rest, framed (smaller on the phone, inside the summary).
const frameOf = (day: SalesDay, isPhone: boolean): Frame => {
  const size = isPhone && canDo("sales.paper") ? "md" : "lg";
  return isMain(day) ? { variant: "primary", size } : { class: styles.framed, size };
};

// The cash register's button: open it, close it (once there are sales or money moved) or see how it was closed.
export const CashButton = (): JSX.Element | null => {
  const sales = useSales();
  const isPhone = useViewport().isPhone.value;
  const day = sales.day.value;
  if (!hasCashButton(day)) return null;
  const { label, ...look } = lookOf(sales, day);
  return (
    <Button isBlock data-shortcut="sales.cash" {...frameOf(day, isPhone)} {...look}>
      {label}
    </Button>
  );
};
