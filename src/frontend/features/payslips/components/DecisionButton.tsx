// RF-RS-25: a button that decides over the receipt on screen. While a change of one's own is being saved it waits: the amounts are about to
// change.
import type { JSX } from "preact";
import { Button, type ButtonProps } from "@modules/ui-kit/client/ui/Button/Button";
import type { OpenReceipt } from "../createReceipt";

export type DecisionButtonProps = ButtonProps & { open: OpenReceipt; onClick: () => void };

export const DecisionButton = ({ open, onClick, ...look }: DecisionButtonProps): JSX.Element => (
  <Button
    {...look}
    isBusy={open.isSaving.value}
    onClick={() => {
      // The keyboard gets to a busy one too.
      if (!open.isSaving.value) onClick();
    }}
  />
);
