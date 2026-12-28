// CU-24 RF-TE-26 (P-25): one action with its key: changed by touching it and pressing the new one.
import type { JSX, RefObject } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { Button } from "@modules/ui-kit/client/ui/index";
import type { ShownAction, WaitingKey } from "../createShortcuts";
import { useShortcuts } from "../useShortcuts";
import { KeyCaps } from "./KeyCaps";
import { ProblemNotice } from "./ProblemNotice";
import { WaitingRow } from "./WaitingRow";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ActionRow.module.css";

const ResetButton = ({ action }: { action: ShownAction }): JSX.Element => {
  const store = useShortcuts();
  return (
    <Button
      variant="plain"
      size="sm"
      icon="rotate-ccw"
      label={`Volver a como viene «${action.name}»`}
      onClick={() => store.reset(action)}
    >
      Volver a como viene
    </Button>
  );
};

const Actions = ({ action }: { action: ShownAction }): JSX.Element => {
  const store = useShortcuts();
  const verb = action.keys === null ? "Poner" : "Cambiar";
  return (
    <>
      {action.isOwn && <ResetButton action={action} />}
      {action.keys === null ? <span class={styles.none}>Sin tecla</span> : <KeyCaps keys={action.keys} />}
      <Button
        variant="soft"
        size="sm"
        label={`${verb} la tecla de «${action.name}»`}
        onClick={() => store.askKey(action)}
      >
        {verb}
      </Button>
    </>
  );
};

// Done waiting, the cursor goes back to the row's button, if nothing else has it.
const focusBack = (row: HTMLElement | null): void => {
  if (document.activeElement === document.body)
    row?.querySelector<HTMLElement>("button:last-of-type")?.focus();
};

const useFocusBack = (row: RefObject<HTMLElement | null>, isWaiting: boolean): void => {
  const wasWaiting = useRef(false);
  useEffect(() => {
    if (wasWaiting.current && !isWaiting) focusBack(row.current);
    wasWaiting.current = isWaiting;
  }, [isWaiting]);
};

const Row = ({ action, wait }: { action: ShownAction; wait: WaitingKey | null }): JSX.Element => (
  <>
    <div class={styles.line}>
      <span class={`${text.row} ${text.grow}`}>{action.name}</span>
      {wait ? <WaitingRow /> : <Actions action={action} />}
    </div>
    {wait?.problem && <ProblemNotice problem={wait.problem} />}
  </>
);

export const ActionRow = ({ action }: { action: ShownAction }): JSX.Element => {
  const waiting = useShortcuts().waiting.value;
  const isWaiting = waiting?.action.id === action.id;
  const row = useRef<HTMLLIElement>(null);
  useFocusBack(row, isWaiting);
  return (
    <li ref={row} class={`${styles.row} ${isWaiting ? styles.isWaiting : ""}`}>
      <Row action={action} wait={isWaiting ? waiting : null} />
    </li>
  );
};
