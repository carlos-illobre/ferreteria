// CU-19 RF-US-36: a person of Roles: their address and when they last came in.
import type { ComponentChildren, JSX } from "preact";
import { Avatar, ListItem } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./RoleHolders.module.css";

export interface PersonItemProps {
  user: AuthorizedUser;
  end?: ComponentChildren;
  note?: string | undefined;
  // Without it the row opens nothing; the arrows mark it all the same (RF-TE-04).
  onClick?: (() => void) | undefined;
}

export const PersonItem = ({ user, end, note, onClick }: PersonItemProps): JSX.Element => (
  <ListItem
    isMarkable
    lead={<Avatar initials={user.email.slice(0, 2).toUpperCase()} />}
    end={end}
    {...(onClick ? { onClick } : {})}
  >
    <span class={`${text.row} ${styles.email}`}>{user.email}</span>
    <span class={text.quieter}>{user.isYou ? `Vos · ${user.lastSeen}` : user.lastSeen}</span>
    {note && <span class={text.quieter}>{note}</span>}
  </ListItem>
);
