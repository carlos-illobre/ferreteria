// CU-12 RF-CO-05 RNF-06
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot, Stack } from "@modules/ui-kit/client/ui/index";
import { OrderDiscount } from "./OrderDiscount";
import { OrderTotals } from "./OrderTotals";

// RNF-06: on the phone, the order's discounts are tapped to change them, with the sum under them.
export const DiscountSheet = ({ onClose }: { onClose: () => void }): JSX.Element => (
  <Overlay
    title="Descuento del pedido"
    foot={
      <OverlayFoot>
        <Button variant="soft" onClick={onClose}>
          Cerrar
        </Button>
      </OverlayFoot>
    }
    onClose={onClose}
  >
    <Stack>
      <OrderDiscount />
      <OrderTotals hasSteps />
    </Stack>
  </Overlay>
);
