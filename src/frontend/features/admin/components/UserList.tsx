// CU-01 RF-US-01 RF-US-11, CU-19 RF-US-18
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar, Button, List, ListItem, showToast } from "@lib/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import { useAdmin } from "../useAdmin";
import { UserRoles } from "./UserRoles";
import { UserRolesSheet } from "./UserRolesSheet";
import text from "@lib/theme/text.module.css";
import styles from "./UsersCard.module.css";

// RF-US-11: nobody takes their own access away; the tip says why (on the wrapper: a disabled
// button gets no mouse).
const RemoveButton = ({ user }: { user: AuthorizedUser }): JSX.Element => {
  const admin = useAdmin();
  const button = (
    <Button
      variant="plain"
      size="sm"
      isIcon
      label={user.isYou ? "No podés quitar tu propio acceso" : "Quitar el acceso"}
      tip={user.isYou ? undefined : "Quitar el acceso"}
      icon="user-minus"
      isDisabled={Boolean(user.isYou)}
      onClick={() => admin.removeUser(user.email)}
    />
  );
  if (!user.isYou) return button;
  return (
    <span class={styles.self} data-tip="No podés quitar tu propio acceso">
      {button}
    </span>
  );
};

// CU-19: the person's roles, to change; only once the server sends them.
const Ends = ({ user, onRoles }: { user: AuthorizedUser; onRoles: () => void }): JSX.Element => (
  <>
    {user.roles && (
      <Button
        variant="plain"
        size="sm"
        isIcon
        label="Cambiar los roles"
        tip="Cambiar los roles"
        icon="key-round"
        onClick={onRoles}
      />
    )}
    <RemoveButton user={user} />
  </>
);

// The person's roles change on screen; the slice saves them one by one (RF-US-27).
const useRolesSheet = (): [
  AuthorizedUser | null,
  (user: AuthorizedUser | null) => void,
  (roles: string[]) => void,
] => {
  const admin = useAdmin();
  const [user, setUser] = useState<AuthorizedUser | null>(null);
  const save = (roles: string[]): void => {
    if (!user) return;
    admin.users.value = admin.users.value.map((one) => (one.email === user.email ? { ...one, roles } : one));
    setUser(null);
    showToast({
      text: user.isYou ? "Se guardaron tus roles" : `Se guardaron los roles de ${user.email}`,
      isOk: true,
    });
  };
  return [user, setUser, save];
};

// The accounts that may sign in, each with its roles and the way to take its access away (it closes its sessions).
export const UserList = ({ class: className }: { class?: string | undefined }): JSX.Element => {
  const admin = useAdmin();
  const [editing, setEditing, save] = useRolesSheet();
  return (
    <>
      <List class={className}>
        {admin.users.value.map((user, index) => (
          <ListItem
            key={user.email}
            lead={<Avatar initials={`U${index + 1}`} />}
            end={<Ends user={user} onRoles={() => setEditing(user)} />}
          >
            <span class={`${text.row} ${styles.email}`}>{user.email}</span>
            <span class={text.quieter}>{user.isYou ? `Vos · ${user.lastSeen}` : user.lastSeen}</span>
            <UserRoles user={user} roles={admin.roles} />
          </ListItem>
        ))}
      </List>
      {editing && (
        <UserRolesSheet user={editing} roles={admin.roles} onClose={() => setEditing(null)} onSave={save} />
      )}
    </>
  );
};
