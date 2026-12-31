// CU-01 RF-US-01 RF-US-11, CU-19 RF-US-18 RF-US-20 RF-US-22 RF-US-35 RF-US-38
import type { ComponentProps, JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar, Button, List, ListItem, useViewport } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import { canDo } from "@domain/Access/canDo";
import { canRemoveUser } from "../canRemoveUser";
import type { AdminStore } from "../AdminContext";
import { changeableRoles } from "../changeableRoles";
import { useAdmin } from "../useAdmin";
import { RemoveUserDialog } from "./RemoveUserDialog";
import { RolesOfUser } from "./RolesOfUser";
import { UserRoles } from "./UserRoles";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./UsersCard.module.css";

// RF-US-11: nobody takes their own access away; the button is off and says so (RF-GE-14).
const RemoveButton = ({ user }: { user: AuthorizedUser }): JSX.Element => {
  const admin = useAdmin();
  const [isAsking, setIsAsking] = useState(false);
  const remove = (): void => {
    setIsAsking(false);
    admin.removeUser(user.email);
  };
  return (
    <>
      <Button
        {...{ variant: "plain", size: "sm", isIcon: true, icon: "user-minus" }}
        label="Quitar el acceso"
        tip="Quitar el acceso"
        offWhy={user.isYou ? "No podés quitar tu propio acceso." : null}
        data-more
        data-danger
        onClick={() => setIsAsking(true)}
      />
      {isAsking && (
        <RemoveUserDialog email={user.email} onClose={() => setIsAsking(false)} onRemove={remove} />
      )}
    </>
  );
};

// CU-19: the person's roles, to change, and their access, to take away: each only for whoever may.
const Ends = ({ user, onRoles }: { user: AuthorizedUser; onRoles: () => void }): JSX.Element => (
  <>
    {changeableRoles(user, useAdmin().roles).length > 0 && (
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

// What the arrows and a tap do on a row: it opens what the person can do, for whoever may look (RF-US-38). One
// just authorized has no id until the server answers.
const openingOf = (
  { userAccess }: AdminStore,
  { id }: AuthorizedUser,
): Partial<ComponentProps<typeof ListItem>> =>
  id !== undefined && canDo("users.access")
    ? { onMainClick: () => userAccess.open(id), hasChevron: true }
    : { isMarkable: true };

const Texts = ({ user }: { user: AuthorizedUser }): JSX.Element => {
  const { roles } = useAdmin();
  return (
    <>
      <span class={`${text.row} ${styles.email}`}>{user.email}</span>
      <span class={text.quieter}>{user.isYou ? `Vos · ${user.lastSeen}` : user.lastSeen}</span>
      {roles && <UserRoles user={user} roles={roles} />}
    </>
  );
};

const UserItem = ({ user, index }: { user: AuthorizedUser; index: number }): JSX.Element => {
  const admin = useAdmin();
  const [isChanging, setIsChanging] = useState(false);
  const isBeside = !useViewport().isPhone.value;
  return (
    <>
      <ListItem
        {...openingOf(admin, user)}
        isOpen={isBeside && admin.userAccess.opened.value === user}
        lead={<Avatar initials={`U${index + 1}`} />}
        end={<Ends user={user} onRoles={() => setIsChanging(true)} />}
      >
        <Texts user={user} />
      </ListItem>
      {isChanging && <RolesOfUser user={user} onClose={() => setIsChanging(false)} />}
    </>
  );
};

// The accounts that may sign in, each with its roles and the way to take its access away (it closes its sessions).
export const UserList = ({ class: className }: { class?: string | undefined }): JSX.Element => (
  <List class={className}>
    {useAdmin().users.value.map((user, index) => (
      <UserItem key={user.email} user={user} index={index} />
    ))}
  </List>
);
