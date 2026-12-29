// RF-GE-13: the button that throws away what was not saved: with something to lose, it asks first.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { ButtonProps } from "@modules/ui-kit/client/ui/Button/Button";
import { Button } from "@modules/ui-kit/client/ui/index";
import { DiscardDialog } from "./DiscardDialog";

export interface DiscardButtonProps extends ButtonProps {
  hasChanges: boolean;
  onDiscard: () => void;
}

export const DiscardButton = ({ hasChanges, onDiscard, ...button }: DiscardButtonProps): JSX.Element => {
  const [isAsking, setIsAsking] = useState(false);
  const discard = (): void => {
    setIsAsking(false);
    onDiscard();
  };
  return (
    <>
      <Button {...button} onClick={hasChanges ? () => setIsAsking(true) : onDiscard} />
      {isAsking && <DiscardDialog onClose={() => setIsAsking(false)} onDiscard={discard} />}
    </>
  );
};
