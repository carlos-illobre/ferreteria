// One item of a List: a button when it does something. Also replaces
// the phone lists by hand: catalog PhoneItem (CatalogPhone .list/.item), sell PhoneLine and CustomerDialog
// (sellList); the Thumb tilts on hover through its data-thumb.
import type { ComponentChildren, JSX } from "preact";
import { Icon } from "../Icon/Icon";
import { asButton } from "../asButton/asButton";
import { useRowAdded } from "../useRowAdded/useRowAdded";
import styles from "./List.module.css";

export interface ListItemProps {
  // The main lines: name, then the quieter details.
  children: ComponentChildren;
  // A tile, photo or avatar on the left.
  lead?: ComponentChildren;
  // Amount or state on the right.
  end?: ComponentChildren;
  // «›»: the item opens another screen.
  hasChevron?: boolean;
  // The one shown beside the list.
  isOpen?: boolean;
  class?: string | undefined;
  // Its id when the same item is also a card of a Board (useStoredView animates between both).
  viewItem?: string | undefined;
  // With it the item is a button.
  onClick?: (event: MouseEvent) => void;
  // Only the main lines open it, the item holds other controls (a photo, a stepper: sell PhoneLine).
  onMainClick?: () => void;
  // It opens nothing but has something to do: the arrows mark it too (RF-TE-04).
  isMarkable?: boolean;
  // It is there, but what it has inside cannot be used yet.
  isLocked?: boolean;
}

const Main = ({ children, onMainClick }: ListItemProps): JSX.Element => {
  if (!onMainClick) return <span class={styles.main}>{children}</span>;
  return (
    <span class={styles.main} data-mark-main data-row {...asButton(onMainClick)}>
      {children}
    </span>
  );
};

const Parts = (props: ListItemProps): JSX.Element => (
  <>
    {props.lead}
    <Main {...props} />
    {props.end !== undefined && <span class={styles.end}>{props.end}</span>}
    {props.hasChevron && <Icon name="chevron-right" class={styles.chevron} />}
  </>
);

const markOf = ({ onMainClick, isMarkable }: ListItemProps): "" | undefined =>
  onMainClick || isMarkable ? "" : undefined;

export const ListItem = (props: ListItemProps): JSX.Element => {
  const look = `${styles.item} ${useRowAdded()} ${props.isOpen ? styles.isOpen : ""} ${props.class ?? ""}`;
  if (!props.onClick)
    return (
      <div class={look} data-view-item={props.viewItem} data-mark={markOf(props)} inert={props.isLocked}>
        <Parts {...props} />
      </div>
    );
  return (
    <button
      type="button"
      class={look}
      data-view-item={props.viewItem}
      data-mark
      data-row
      onClick={props.onClick}
    >
      <Parts {...props} />
    </button>
  );
};
