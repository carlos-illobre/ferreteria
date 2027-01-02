// RF-VE-18: back to units, the stock counted changes: it is shown and asked before.
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { StockChange } from "./StockChange";

export interface BackToUnitsProps {
  product: Product;
  onAccept: () => void;
  onClose: () => void;
}

export const BackToUnits = ({ product, onAccept, onClose }: BackToUnitsProps): JSX.Element => (
  <Overlay
    title="¿Volver a venderlo por unidad?"
    subtitle={product.name}
    icon="package"
    width={420}
    foot={
      <OverlayFoot back={{ onClick: onClose }}>
        <Button variant="soft" data-shortcut="window.main" onClick={onAccept}>
          Volver a unidades
        </Button>
      </OverlayFoot>
    }
    onClose={onClose}
  >
    <StockChange product={product} to={{ unit: null, content: null }} />
  </Overlay>
);
