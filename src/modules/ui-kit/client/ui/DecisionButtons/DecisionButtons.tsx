// Decide between two ways: the main one big and the other quiet under it (anomalies, and feedback «Marcar hecho» /
// «Descartar»). Pass isBusy while the request runs.
import type { JSX } from "preact";
import { Button } from "../Button/Button";
import type { IconName } from "../Icon/Icon";

export interface DecisionButtonsProps {
  // The suggested way: the main button.
  mainLabel: string;
  // The other way: a quiet button under it ("": none).
  otherLabel: string;
  mainIcon?: IconName | undefined;
  // The phone's page: the quiet one is as wide as the main one, and a bit bigger.
  isWide?: boolean;
  // The main one shows its spinner (the screen's wait, from its api).
  isBusy?: boolean;
  // Why the main one can do nothing yet; the other way stays available (an anomaly's «Ver el pedido» while no comment is written).
  offWhy?: string | null;
  // Why the other one can do nothing: it asks for something the person lacks.
  otherOffWhy?: string | null;
  // The data-shortcut of each; isMainAsked: the main one only gets the cursor (data-shortcut-ask).
  mainShortcut?: string;
  otherShortcut?: string;
  isMainAsked?: boolean;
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
      offWhy={props.offWhy}
      data-shortcut={props.mainShortcut}
      data-shortcut-ask={props.isMainAsked || undefined}
      onClick={props.onMain}
    >
      <span>{props.mainLabel}</span>
    </Button>
    {props.otherLabel && (
      <Button
        variant="plain"
        size={props.isWide ? "md" : "sm"}
        isBlock={Boolean(props.isWide)}
        offWhy={props.otherOffWhy}
        data-shortcut={props.otherShortcut}
        onClick={props.onOther}
      >
        {props.otherLabel}
      </Button>
    )}
  </>
);
