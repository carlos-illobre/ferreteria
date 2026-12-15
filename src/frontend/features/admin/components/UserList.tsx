// CU-01 RF-US-01
import type { JSX } from "preact";
import { Avatar, Button, Icon, List, ListItem } from "@lib/ui/index";
import { useAdmin } from "../useAdmin";
import text from "./adminText.module.css";
import styles from "./UsersCard.module.css";

// The accounts that may sign in, each with the way to take its access away (it closes its sessions).
export const UserList = ({ class: className }: { class?: string | undefined }): JSX.Element => {
  const admin = useAdmin();
  return (
    <List class={className}>
      {admin.users.value.map((user, index) => (
        <ListItem
          key={user.email}
          lead={<Avatar initials={`U${index + 1}`} />}
          end={
            <Button
              variant="plain"
              size="sm"
              isIcon
              label="Quitar el acceso"
              tip="Quitar el acceso"
              onClick={() => admin.removeUser(user.email)}
            >
              <Icon name="user-minus" size="s" />
            </Button>
          }
        >
          <span class={`${text.row} ${styles.email}`}>{user.email}</span>
          <span class={text.quieter}>{user.lastSeen}</span>
        </ListItem>
      ))}
    </List>
  );
};
