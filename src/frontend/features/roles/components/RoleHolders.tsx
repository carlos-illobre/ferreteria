// CU-19 RF-US-36 RF-US-20 RF-US-22: who has the open role, and giving it or taking it away.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { GoRow, Icon, List, Notice } from "@modules/ui-kit/client/ui/index";
import { canChangeRole } from "@domain/RoleGiving/canChangeRole";
import { keptRoleNote } from "@domain/RoleGiving/keptRoleNote";
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role } from "@shared/roles/types";
import { roleCandidates } from "../roleCandidates";
import { useRoles } from "../useRoles";
import { PersonItem } from "./PersonItem";
import checks from "./PermissionChecks.module.css";
import styles from "./RoleHolders.module.css";

const TakeSign = (): JSX.Element => (
  <span class={styles.take}>
    <Icon name="user-minus" size="s" />
    Quitar
  </span>
);

// One person; the whole row asks to take the role away, for whoever may.
const Holder = ({ user, role }: { user: AuthorizedUser; role: Role }): JSX.Element => {
  const store = useRoles();
  if (store.isDirty.value || !canChangeRole(user, role)) return <PersonItem user={user} />;
  const note = keptRoleNote(user, role);
  if (note) return <PersonItem user={user} note={note} />;
  return <PersonItem user={user} end={<TakeSign />} onClick={() => (store.taking.value = user)} />;
};

const Holders = ({ role }: { role: Role }): JSX.Element => {
  const holders = useRoles().holders.value;
  if (!holders.length)
    return (
      <Notice tone="neutral" icon="users" isInline>
        Nadie tiene este rol todavía.
      </Notice>
    );
  return (
    <List>
      {holders.map((user) => (
        <Holder key={user.email} user={user} role={role} />
      ))}
    </List>
  );
};

interface PeopleProps {
  users: AuthorizedUser[];
  role: Role;
}

// With changes of the role not saved yet, only its people show: giving it now would give it as it was.
const Unsaved = ({ users, role }: PeopleProps): JSX.Element | null => {
  const holders = useRoles().holders.value;
  const mayChange = holders.some((user) => canChangeRole(user, role)) || roleCandidates(users, role).length;
  return mayChange ? (
    <p class={styles.quiet}>Guardá o descartá los cambios del rol para dárselo o quitárselo a alguien.</p>
  ) : null;
};

const Give = ({ users, role }: PeopleProps): JSX.Element | null => {
  const store = useRoles();
  if (users.length === store.holders.value.length)
    return <p class={styles.quiet}>Ya lo tienen todos los que pueden entrar.</p>;
  if (!roleCandidates(users, role).length) return null;
  return (
    <GoRow icon="user-plus" onClick={() => (store.isGiving.value = true)}>
      Dárselo a alguien
    </GoRow>
  );
};

// Nothing for whoever does not see the people in Administración either (ADR-0047 §3): only how many, in the list.
export const RoleHolders = ({ role }: { role: Role }): JSX.Element | null => {
  const store = useRoles();
  const users = store.users.value;
  if (!users) return null;
  const count = store.holders.value.length;
  const Change = store.isDirty.value ? Unsaved : Give;
  return (
    <section class={styles.holders} aria-label="Quiénes lo tienen">
      <h3 class={checks.title}>
        Quiénes lo tienen
        {count > 0 && <span class={checks.total}>{countText(count, "persona")}</span>}
      </h3>
      <Holders role={role} />
      <Change users={users} role={role} />
    </section>
  );
};
