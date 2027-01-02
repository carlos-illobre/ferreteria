// CU-10 RF-VE-13 RF-US-22
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { LinkButton } from "@modules/ui-kit/client/ui/index";
import type { CashOpening, SalesDay } from "@shared/sales/types";
import { cashState } from "../cashState";
import { useSales } from "../useSales";
import text from "@modules/ui-kit/client/theme/text.module.css";

const Correct = (): JSX.Element => {
  const { layer } = useSales();
  return (
    <>
      {" "}
      <LinkButton onClick={() => (layer.value = { kind: "change" })}>Corregir el cambio</LinkButton>
    </>
  );
};

// Closed by itself, nothing else says its change.
const openedText = (day: SalesDay, { time, change }: CashOpening): string => {
  const opened = `Se abrió sola con la primera venta · ${time}`;
  return cashState(day) === "uncounted"
    ? `${opened} · cambio ${formatMoney(change).replace(" ", "\u00a0")}`
    : opened;
};

// «Se abrió sola con la primera venta · 09:12», until somebody counts it: its change is the last opening's, so it can be corrected.
export const OpenedAlone = (): JSX.Element | null => {
  const day = useSales().day.value;
  const { opening, close } = day;
  if (close || !opening?.isAutomatic) return null;
  return (
    <span class={text.quieter}>
      {openedText(day, opening)}
      {canDo("cash.manage") && <Correct />}
    </span>
  );
};
