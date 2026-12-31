// CU-19 RF-US-38 RF-US-18 RF-US-22
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { Avatar, Button, Notice, SearchField, Segmented } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import type { HeldRole, UserAccess } from "@shared/userAccess/types";
import { accessCounts, type AccessFilter } from "../accessSections";
import { accessWords } from "../accessWords";
import { changeableRoles } from "../changeableRoles";
import { useAdmin } from "../useAdmin";
import { RolesOfUser } from "./RolesOfUser";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./UserAccess.module.css";

export interface AccessTopProps {
  user: AuthorizedUser;
  access: UserAccess | null | undefined;
}

const seenText = ({ isYou, lastSeen }: AuthorizedUser, name: string | null | undefined): string =>
  [name, isYou && "Vos", lastSeen].filter(Boolean).join(" · ");

const Who = ({ user, access }: AccessTopProps): JSX.Element => (
  <div class={styles.who}>
    <Avatar initials={user.email.slice(0, 2).toUpperCase()} size="lg" />
    <span class={styles.whoTexts}>
      <b class={styles.email}>{user.email}</b>
      <span class={text.quieter}>{seenText(user, access?.name)}</span>
    </span>
  </div>
);

// Each role opens in Roles, which whoever may look at this may open too.
const RoleLink = ({ role }: { role: HeldRole }): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Button
      size="sm"
      icon="key-round"
      tip="Ver este rol en Roles"
      onClick={() => navigate(`/roles?role=${encodeURIComponent(role.id)}`)}
    >
      {role.name}
    </Button>
  );
};

const HeldRoles = ({ user, access }: { user: AuthorizedUser; access: UserAccess }): JSX.Element => {
  const words = accessWords(user.isYou);
  const [isChanging, setIsChanging] = useState(false);
  const canChange = changeableRoles(user, useAdmin().roles).length > 0;
  return (
    <section class={styles.roles} aria-label={words.roles}>
      <h3 class={styles.label}>{words.roles}</h3>
      {access.roles.map((role) => (
        <RoleLink key={role.id} role={role} />
      ))}
      {!access.roles.length && <span class={styles.none}>Ninguno todavía</span>}
      {canChange && (
        <Button
          variant="soft"
          size="sm"
          icon="pencil"
          class={styles.change}
          onClick={() => setIsChanging(true)}
        >
          {words.changeRoles}
        </Button>
      )}
      {isChanging && <RolesOfUser user={user} onClose={() => setIsChanging(false)} />}
    </section>
  );
};

const Filters = ({ user, access }: { user: AuthorizedUser; access: UserAccess }): JSX.Element => {
  const { filter, query } = useAdmin().userAccess;
  const words = accessWords(user.isYou);
  const { can, cannot } = accessCounts(access);
  return (
    <div class={styles.filters}>
      <Segmented<AccessFilter>
        label="Qué se muestra"
        value={filter.value}
        options={[
          { value: "all", label: "Todos" },
          { value: "can", label: words.can, count: can },
          { value: "cannot", label: words.cannot, count: cannot },
        ]}
        onChange={(value) => (filter.value = value)}
      />
      <SearchField
        size="sm"
        class={styles.search}
        value={query.value}
        placeholder="Buscá un permiso"
        onInput={(value) => (query.value = value)}
      />
    </div>
  );
};

// Who it is, their roles with the way to change them, and what to show of what they can do.
export const AccessTop = ({ user, access }: AccessTopProps): JSX.Element => (
  <>
    <Who user={user} access={access} />
    {access && <HeldRoles user={user} access={access} />}
    {access && <Filters user={user} access={access} />}
    {access === null && (
      <Notice tone="urgent" icon="circle-alert" isInline>
        Esta persona ahora no puede entrar a Ferrebress: no puede hacer nada.
      </Notice>
    )}
  </>
);
