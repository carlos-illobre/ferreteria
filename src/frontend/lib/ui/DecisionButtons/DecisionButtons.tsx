// Decide between two ways: the main one big and the other quiet under it (anomalies, and
// feedback «Marcar hecho» / «Descartar»). Replaces the open state of
// features/feedback/components/StateButtons.tsx (mainIcon "check" also on the phone) and
// features/anomalies/components/ResolveButtons.tsx (mainIcon "check" only on the computer; isDisabled
// until the comment). Their fake setTimeout wait goes to their api: pass isBusy while it runs.
import type { JSX } from "preact";
import { Button } from "../Button/Button";
import type { IconName } from "../Icon/Icon";

export interface DecisionButtonsProps {
  // The suggested way: the main button.
  mainLabel: string;
  // The other way: a quiet button under it.
  otherLabel: string;
  mainIcon?: IconName | undefined;
  // The phone's page: the quiet one is as wide as the main one, and a bit bigger.
  isWide?: boolean;
  // The main one shows its spinner (the screen's wait, from its api).
  isBusy?: boolean;
  // Only the main one: the other way stays available (an anomaly's «Ver el pedido» while no comment is written).
  isDisabled?: boolean;
  onMain: () => void;
  onOther: () => void;
}

export const DecisionButtons = (props: DecisionButtonsProps): JSX.Element => (
  <>
    <Button
      variant="primary"
      size="lg"
      isBlock
      icon={props.mainIcon}
      isBusy={Boolean(props.isBusy)}
      isDisabled={Boolean(props.isDisabled)}
      onClick={props.onMain}
    >
      <span>{props.mainLabel}</span>
    </Button>
    <Button
      variant="plain"
      size={props.isWide ? "md" : "sm"}
      isBlock={Boolean(props.isWide)}
      onClick={props.onOther}
    >
      {props.otherLabel}
    </Button>
  </>
);
