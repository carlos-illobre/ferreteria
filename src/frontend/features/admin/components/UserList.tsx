// CU-01 RF-US-01 RF-US-11, CU-19 RF-US-18 RF-US-20 RF-US-22 RF-US-35
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar, Button, List, ListItem } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";
import { canChangeRole } from "@domain/RoleGiving/canChangeRole";
import { canRemoveUser } from "../canRemoveUser";
import { useAdmin } from "../useAdmin";
import { RemoveUserDialog } from "./RemoveUserDialog";
import { UserRoles } from "./UserRoles";
import { UserRolesSheet } from "./UserRolesSheet";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./UsersCard.module.css";

// RF-US-11: nobody takes their own access away; the tip says why (on the wrapper: a disabled
// button gets no mouse).
const RemoveButton = ({ user }: { user: AuthorizedUser }): JSX.Element => {
  const admin = useAdmin();
  const [isAsking, setIsAsking] = useState(false);
  const remove = (): void => {
    setIsAsking(false);
    admin.removeUser(user.email);
  };
  const button = (
    <Button
      variant="plain"
      size="sm"
      isIcon
      label={user.isYou ? "No podés quitar tu propio acceso" : "Quitar el acceso"}
      tip={user.isYou ? undefined : "Quitar el acceso"}
      icon="user-minus"
      data-more
      data-danger
      isDisabled={Boolean(user.isYou)}
      onClick={() => setIsAsking(true)}
    />
  );
  if (!user.isYou)
    return (
      <>
        {button}
        {isAsking && (
          <RemoveUserDialog email={user.email} onClose={() => setIsAsking(false)} onRemove={remove} />
        )}
      </>
    );
  return (
    <span class={styles.self} data-tip="No podés quitar tu propio acceso">
      {button}
    </span>
  );
};

// RF-US-18 RF-US-22: the roles of the person that the one signed in may give or take; none, no key.
const changeableOf = (user: AuthorizedUser, roles: RoleChoice[] | null): RoleChoice[] =>
  roles?.filter((role) => canChangeRole(user, role)) ?? [];

// CU-19: the person's roles, to change, and their access, to take away: each only for whoever may.
const Ends = ({ user, onRoles }: { user: AuthorizedUser; onRoles: () => void }): JSX.Element => (
  <>
    {changeableOf(user, useAdmin().roles).length > 0 && (
      <Button
        variant="plain"
        size="sm"
        isIcon
        label="Cambiar los roles"
        tip="Cambiar los roles"
        icon="key-round"
        data-more
        onClick={onRoles}
      />
    )}
    {canRemoveUser(user) && <RemoveButton user={user} />}
  </>
);

// The person's roles change on screen and are saved one by one (RF-US-27).
const useRolesSheet = (): [
  AuthorizedUser | null,
  (user: AuthorizedUser | null) => void,
  (roles: string[]) => void,
] => {
  const admin = useAdmin();
  const [user, setUser] = useState<AuthorizedUser | null>(null);
  const save = (roles: string[]): void => {
    if (user) admin.saveUserRoles(user.email, roles);
    setUser(null);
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
            isMarkable
            lead={<Avatar initials={`U${index + 1}`} />}
            end={<Ends user={user} onRoles={() => setEditing(user)} />}
          >
            <span class={`${text.row} ${styles.email}`}>{user.email}</span>
            <span class={text.quieter}>{user.isYou ? `Vos · ${user.lastSeen}` : user.lastSeen}</span>
            {admin.roles && <UserRoles user={user} roles={admin.roles} />}
          </ListItem>
        ))}
      </List>
      {editing && (
        <UserRolesSheet
          user={editing}
          roles={changeableOf(editing, admin.roles)}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
    </>
  );
};
