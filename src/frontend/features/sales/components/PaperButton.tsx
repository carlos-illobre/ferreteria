// CU-10 RF-VE-05 RF-US-22: «Cargar ventas en papel», over the list they go into: the day's sales kept in the notebook.
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { Button } from "@modules/ui-kit/client/ui/index";
import { useSales } from "../useSales";
import styles from "./SalesTools.module.css";

export const PaperButton = (): JSX.Element | null => {
  const { layer } = useSales();
  if (!canDo("sales.paper")) return null;
  return (
    <Button
      icon="calendar-clock"
      class={styles.paper}
      data-shortcut="sales.paper"
      onClick={() => (layer.value = { kind: "paper" })}
    >
      Cargar ventas en papel
    </Button>
  );
};
