// ADR-0009: a dropdown next to its anchor on the desktop, a sheet with big rows on the phone.
import type { JSX } from "preact";
import type { IconName } from "../Icon/Icon";
import { Sheet } from "../Overlay/Sheet";
import { Popover, type PopoverProps } from "../Popover/Popover";
import { useViewport } from "../useViewport/useViewport";
import { MenuList } from "./MenuList";

export interface MenuItem {
  icon?: IconName;
  label: string;
  sub?: string;
  count?: number;
  isDanger?: boolean;
  hasChevron?: boolean;
  isSelected?: boolean;
  onClick: () => void;
}

export interface MenuProps extends Omit<PopoverProps, "children"> {
  items: (MenuItem | "separator")[];
  title?: string;
}

export const Menu = (props: MenuProps): JSX.Element => {
  const list = <MenuList items={props.items} onClose={props.onClose} />;
  if (useViewport().isPhone.value)
    return (
      <Sheet
        {...(props.title === undefined ? {} : { title: props.title })}
        onClose={props.onClose}
        onOutside={props.onClose}
      >
        {list}
      </Sheet>
    );
  return (
    <Popover width={260} {...props} role="menu">
      {list}
    </Popover>
  );
};
