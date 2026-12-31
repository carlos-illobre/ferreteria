// The screen's actions in the header, never a «…» menu (docs/ux/lineamientos.md): on the computer quiet buttons next
// to the title with a «?» that says what each does, the main one and «Lista | Tablero» among the header's buttons; on
// the phone, soft ones under the title.
import type { ComponentChildren, JSX } from "preact";
import { Button } from "../Button/Button";
import { Help } from "../Help/Help";
import type { IconName } from "../Icon/Icon";
import { Fill } from "../Slot/Fill";
import { useViewport } from "../useViewport/useViewport";
import type { StoredView } from "../ViewSwitch/useStoredView";
import { ViewSwitch } from "../ViewSwitch/ViewSwitch";
import styles from "./HeadActions.module.css";

export interface HeadAction {
  label: string;
  icon: IconName;
  // What it does, after its name in bold in the «?» (when the help is not given whole).
  help?: ComponentChildren;
  // The screen's main one: on the computer a soft button among the header's buttons, not next to the title.
  isMain?: boolean;
  // What people enter the screen for: the main button's look, while no other on the screen has it.
  isStrong?: boolean;
  // It cancels or deletes something: the soft red button, so it is not taken for a text.
  isDanger?: boolean;
  // Its data-shortcut.
  shortcut?: string;
  onClick: (event: MouseEvent) => void;
}

export interface HeadActionsProps {
  actions: HeadAction[];
  // «Lista | Tablero» (with useStoredView).
  view?: StoredView | undefined;
  // The data-shortcut of its other view.
  viewShortcut?: string;
  helpTitle?: string;
  helpLabel?: string;
  helpWidth?: number | undefined;
  // The «?»'s whole text, instead of one paragraph per action. No help and no action's help: no «?».
  help?: ComponentChildren;
}

// The quiet ones say they may go in a list of «more» (ui-kit README, «Usable with the keyboard»).
const looks = {
  plain: { variant: "plain", size: "sm", class: styles.more, "data-more": true },
  danger: { variant: "danger", size: "sm", "data-more": true },
  phone: { variant: "soft", size: "sm", class: styles.phone },
  main: { variant: "soft", size: "md" },
  strong: { variant: "primary", size: "md" },
} as const;

const ActionButton = ({ action, look }: { action: HeadAction; look: keyof typeof looks }): JSX.Element => (
  <Button {...looks[look]} icon={action.icon} data-shortcut={action.shortcut} onClick={action.onClick}>
    {action.label}
  </Button>
);

const helpOf = (actions: HeadAction[]): ComponentChildren[] =>
  actions
    .filter((action) => action.help !== undefined)
    .map((action, index) => (
      <p key={index}>
        <b>{`${action.label}.`}</b> {action.help}
      </p>
    ));

// «Lista | Tablero» alone stays among the header's buttons, on the phone too.
const ViewsAlone = ({
  view,
  viewShortcut,
}: {
  view: StoredView;
  viewShortcut: string | undefined;
}): JSX.Element => (
  <Fill name="head-actions">
    <ViewSwitch value={view.view} shortcut={viewShortcut} onChange={view.setView} />
  </Fill>
);

// On the phone every action is a soft button in the row under the title, «Lista | Tablero» last.
const PhoneActions = ({ actions, view }: HeadActionsProps): JSX.Element => (
  <Fill name="head-more">
    {actions.map((action, index) => (
      <ActionButton key={index} action={action} look={action.isDanger ? "danger" : "phone"} />
    ))}
    {view && <ViewSwitch value={view.view} onChange={view.setView} class={styles.inMore} />}
  </Fill>
);

const MoreHelp = (props: HeadActionsProps): JSX.Element => (
  <Help
    title={props.helpTitle ?? "Qué hace cada una"}
    width={props.helpWidth ?? 360}
    label={props.helpLabel ?? "Qué hace cada acción"}
  >
    {props.help ?? helpOf(props.actions)}
  </Help>
);

const hasHelp = ({ help, actions }: HeadActionsProps): boolean =>
  help !== undefined || actions.some((action) => action.help !== undefined);

// The main ones after «Lista | Tablero», among the header's buttons.
const MainActions = ({ actions, view, viewShortcut }: HeadActionsProps): JSX.Element | null => {
  const main = actions.filter((action) => action.isMain);
  if (!view && !main.length) return null;
  return (
    <Fill name="head-actions">
      {view && <ViewSwitch value={view.view} shortcut={viewShortcut} onChange={view.setView} />}
      {main.map((action, index) => (
        <ActionButton key={index} action={action} look={action.isStrong ? "strong" : "main"} />
      ))}
    </Fill>
  );
};

const DesktopActions = (props: HeadActionsProps): JSX.Element => (
  <>
    <Fill name="head-more">
      {props.actions
        .filter((action) => !action.isMain)
        .map((action, index) => (
          <ActionButton key={index} action={action} look={action.isDanger ? "danger" : "plain"} />
        ))}
      {hasHelp(props) && <MoreHelp {...props} />}
    </Fill>
    <MainActions {...props} />
  </>
);

export const HeadActions = (props: HeadActionsProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  if (props.view && !props.actions.length)
    return <ViewsAlone view={props.view} viewShortcut={props.viewShortcut} />;
  return isPhone ? <PhoneActions {...props} /> : <DesktopActions {...props} />;
};
