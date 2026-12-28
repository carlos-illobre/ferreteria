// The rows of a menu: its options and separators.
import type { JSX } from "preact";
import { Icon } from "../Icon/Icon";
import type { MenuItem } from "./Menu";
import styles from "./Menu.module.css";

export interface MenuListProps {
  items: (MenuItem | "separator")[];
  onClose: () => void;
}

const rowClass = (item: MenuItem): string =>
  [styles.item, item.isDanger ? styles.danger : "", item.isSelected ? styles.isOn : ""].join(" ");

// What goes after the label: a count, a chevron to another screen, or the check of the chosen option.
const End = ({ item }: { item: MenuItem }): JSX.Element => (
  <>
    {item.count !== undefined && <span class={styles.count}>{item.count}</span>}
    {item.hasChevron && <Icon name="chevron-right" size="s" />}
    {item.isSelected && <Icon name="check" size="s" />}
  </>
);

const Row = ({ item, onClose }: { item: MenuItem; onClose: () => void }): JSX.Element => (
  <button
    type="button"
    role="menuitem"
    class={rowClass(item)}
    aria-current={item.isSelected}
    data-mark
    onClick={() => {
      onClose();
      item.onClick();
    }}
  >
    {item.icon && <Icon name={item.icon} class={styles.icon} />}
    <span class={styles.text}>
      {item.label}
      {item.sub && <small>{item.sub}</small>}
    </span>
    <End item={item} />
  </button>
);

export const MenuList = ({ items, onClose }: MenuListProps): JSX.Element => (
  <div class={styles.list}>
    {items.map((item, index) =>
      item === "separator" ? (
        <div key={index} class={styles.separator} />
      ) : (
        <Row key={item.label} item={item} onClose={onClose} />
      ),
    )}
  </div>
);
