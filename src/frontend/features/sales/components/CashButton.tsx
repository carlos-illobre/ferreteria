// CU-10 RF-VE-09 RF-VE-13 RF-US-22
import type { JSX } from "preact";
import { Button, type IconName } from "@modules/ui-kit/client/ui/index";
import type { SalesDay } from "@shared/sales/types";
import { hasMoves } from "../hasMoves";
import { hasCashButton } from "../hasCashButton";
import type { SalesStore } from "../SalesContext";
import { useSales } from "../useSales";

interface Look {
  label: string;
  icon: IconName;
  variant: "primary" | "soft";
  offWhy?: string | null;
  onClick: () => void;
}

const lookOf = (sales: SalesStore, day: SalesDay): Look => {
  const { opening, close } = day;
  if (!opening)
    return {
      label: "Abrir la caja",
      icon: "lock-open",
      variant: "primary",
      onClick: () => (sales.layer.value = { kind: "open" }),
    };
  if (close) return { label: "Ver el cierre", icon: "rotate-ccw", variant: "soft", onClick: sales.showClose };
  return {
    ...{
      label: "Cerrar la caja",
      icon: "lock",
      variant: "primary",
      offWhy: day.sales.length || hasMoves(day) ? null : "Todavía no hubo ventas ni movimientos de plata.",
    },
    onClick: () => (sales.layer.value = { kind: "close" }),
  };
};

// The cash register's button: open it, close it (once there are sales or money moved) or see how it was closed. The
// phone's bar says it without the icon.
export const CashButton = ({ hasIcon }: { hasIcon: boolean }): JSX.Element | null => {
  const sales = useSales();
  if (!hasCashButton(sales.day.value)) return null;
  const { label, icon, ...look } = lookOf(sales, sales.day.value);
  return (
    <Button size="lg" isBlock data-shortcut="sales.cash" icon={hasIcon ? icon : undefined} {...look}>
      {label}
    </Button>
  );
};
