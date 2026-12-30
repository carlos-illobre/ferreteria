// The usual foot of a dialog: «Cancelar · spacer · action».
import type { ComponentChildren, JSX } from "preact";
import { Button } from "../Button/Button";
import { FootSpacer } from "./FootSpacer";

export interface OverlayFootProps {
  // The plain button first: «Cancelar» unless another label is given («Volver», «Cerrar», «Ahora no»).
  // isStart: the mark of the arrows starts on it.
  back?: { label?: string; isStart?: boolean; onClick: () => void };
  // What else goes before the spacer (after `back`), e.g. «Anular» and «Devolver productos».
  start?: ComponentChildren;
  // What goes after the spacer, at the end of the foot.
  children?: ComponentChildren;
}

export const OverlayFoot = ({ back, start, children }: OverlayFootProps): JSX.Element => (
  <>
    {back && (
      <Button
        variant="plain"
        data-cancel
        data-mark-start={back.isStart ? "" : undefined}
        onClick={back.onClick}
      >
        {back.label ?? "Cancelar"}
      </Button>
    )}
    {start}
    <FootSpacer />
    {children}
  </>
);
