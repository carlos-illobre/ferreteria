// CU-10 CU-13 RF-VE-16 RF-CO-10
import type { JSX } from "preact";
import { Button, Pill } from "@modules/ui-kit/client/ui/index";

export interface AlikeCheckProps {
  product: string;
  onConfirm: (event: MouseEvent) => void;
}

// A product chosen by its likeness, until a person says that it is the one.
export const AlikeCheck = ({ product, onConfirm }: AlikeCheckProps): JSX.Element => (
  <>
    <Pill size="sm" tone="outline">
      Para revisar
    </Pill>
    <Button variant="plain" size="sm" icon="check" label={`Está bien: ${product}`} onClick={onConfirm}>
      Está bien
    </Button>
  </>
);
