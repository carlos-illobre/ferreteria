// CU-10 RF-VE-13 RF-US-22
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { LinkButton } from "@modules/ui-kit/client/ui/index";
import { cashState } from "../cashState";
import { useSales } from "../useSales";
import text from "@modules/ui-kit/client/theme/text.module.css";

const Correct = (): JSX.Element => {
  const { layer } = useSales();
  return (
    <>
      {" · "}
      <LinkButton onClick={() => (layer.value = { kind: "change" })}>Corregir el cambio</LinkButton>
    </>
  );
};

// «Se abrió sola con la primera venta · 09:12», while it is open: its change is the last opening's, so it can be corrected.
export const OpenedAlone = (): JSX.Element | null => {
  const day = useSales().day.value;
  if (cashState(day) !== "open" || !day.opening?.isAutomatic) return null;
  return (
    <span class={text.quieter}>
      {`Se abrió sola con la primera venta · ${day.opening.time}`}
      {canDo("cash.manage") && <Correct />}
    </span>
  );
};
