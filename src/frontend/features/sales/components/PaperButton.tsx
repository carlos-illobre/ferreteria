// CU-10 RF-VE-05 RF-US-22: «Cargar ventas en papel», the screen's main button: the day's sales kept in the notebook. In the
// header on the computer, in the bar on the phone.
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { Button, useViewport } from "@modules/ui-kit/client/ui/index";
import { useSales } from "../useSales";

export const PaperButton = (): JSX.Element | null => {
  const { layer } = useSales();
  const isPhone = useViewport().isPhone.value;
  if (!canDo("sales.paper")) return null;
  return (
    <Button
      variant="primary"
      icon="calendar-clock"
      size={isPhone ? "lg" : "md"}
      isBlock={isPhone}
      data-shortcut="sales.paper"
      onClick={() => (layer.value = { kind: "paper" })}
    >
      Cargar ventas en papel
    </Button>
  );
};
