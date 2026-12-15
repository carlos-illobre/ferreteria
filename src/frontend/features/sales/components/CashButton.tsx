// CU-10 RF-VE-09 RF-VE-13
import type { JSX } from "preact";
import { Button, Icon, type IconName } from "@lib/ui/index";
import type { SalesDay } from "@shared/sales/types";
import type { Sales } from "../createSales";
import { showClose } from "../salesActions";
import { useSales } from "../useSales";

interface Look {
  label: string;
  icon: IconName;
  variant: "primary" | "soft";
  isDisabled?: boolean;
  onClick: () => void;
}

const lookOf = (sales: Sales, { opening, close, sales: list }: SalesDay): Look => {
  if (!opening)
    return {
      label: "Abrir la caja",
      icon: "lock-open",
      variant: "primary",
      onClick: () => (sales.layer.value = { kind: "open" }),
    };
  if (close)
    return { label: "Ver el cierre", icon: "rotate-ccw", variant: "soft", onClick: () => showClose(sales) };
  return {
    ...{ label: "Cerrar la caja", icon: "lock", variant: "primary", isDisabled: !list.length },
    onClick: () => (sales.layer.value = { kind: "close" }),
  };
};

// The cash register's button: open it, close it (once there are sales) or see how it was closed. The
// phone's bar says it without the icon.
export const CashButton = ({ hasIcon }: { hasIcon: boolean }): JSX.Element => {
  const sales = useSales();
  const { label, icon, ...look } = lookOf(sales, sales.day.value);
  return (
    <Button size="lg" isBlock {...look}>
      {hasIcon && <Icon name={icon} />}
      {label}
    </Button>
  );
};
