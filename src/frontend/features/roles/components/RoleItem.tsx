// CU-19 RF-US-16 RF-US-17
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { ListItem, Tile } from "@modules/ui-kit/client/ui/index";
import type { Role } from "@shared/roles/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./RoleList.module.css";

export interface RoleItemProps {
  role: Role;
  isOpen: boolean;
  hasChevron?: boolean;
  onOpen: () => void;
}

const tileOf = (role: Role): JSX.Element => {
  if (role.fixed === "superAdmin") return <Tile icon="shield-check" tone="action" />;
  if (role.fixed === "admin") return <Tile icon="badge-check" tone="brand" />;
  return <Tile icon="key-round" tone="muted" />;
};

const detailOf = (role: Role): string =>
  role.fixed
    ? "Rol del sistema"
    : role.description ||
      (role.permissions.length ? countText(role.permissions.length, "permiso") : "Sin permisos");

// One role: its name, what it is and how many people have it.
export const RoleItem = ({ role, isOpen, hasChevron, onOpen }: RoleItemProps): JSX.Element => (
  <ListItem
    lead={tileOf(role)}
    end={<span class={text.quieter}>{role.people ? countText(role.people, "persona") : "Nadie"}</span>}
    isOpen={isOpen}
    hasChevron={hasChevron ?? false}
    class={styles.item}
    onClick={onOpen}
  >
    <span class={text.row}>{role.name}</span>
    <span class={`${text.quiet} ${styles.detail}`}>{detailOf(role)}</span>
  </ListItem>
);
