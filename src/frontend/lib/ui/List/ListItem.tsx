import type { ComponentChildren, JSX } from "preact";
import { Icon } from "../Icon/Icon";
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
}

const Parts = (props: ListItemProps): JSX.Element => (
  <>
    {props.lead}
    <span class={styles.main}>{props.children}</span>
    {props.end !== undefined && <span class={styles.end}>{props.end}</span>}
    {props.hasChevron && <Icon name="chevron-right" class={styles.chevron} />}
  </>
);

// One item of a List (docs/ux/maqueta/kit/kit.css .item): a button when it does something.
export const ListItem = (props: ListItemProps): JSX.Element => {
  const look = `${styles.item} ${useRowAdded()} ${props.isOpen ? styles.isOpen : ""} ${props.class ?? ""}`;
  if (!props.onClick)
    return (
      <div class={look} data-view-item={props.viewItem}>
        <Parts {...props} />
      </div>
    );
  return (
    <button type="button" class={look} data-view-item={props.viewItem} onClick={props.onClick}>
      <Parts {...props} />
    </button>
  );
};
