// CU-19 RF-US-25 RF-US-27
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import type { Role } from "@shared/roles/types";
import { lossText } from "../lossText";
import { lostPermissions } from "../lostPermissions";
import { useRoles } from "../useRoles";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./RoleHolders.module.css";

const Loser = ({ role, user }: { role: Role; user: AuthorizedUser }): JSX.Element => {
  const lost = lostPermissions(useRoles(), user, role);
  return (
    <li>
      <b>{user.email}</b>
      {user.isYou ? " (vos)" : ""}. {lossText(lost, Boolean(user.isYou))}
    </li>
  );
};

// RF-US-25: who loses it and what each one can no longer do, said before; how many, to whoever does not see the people.
const WhoLoses = ({ role }: { role: Role }): JSX.Element => {
  const users = useRoles().users.value?.filter((user) => user.roles?.includes(role.id));
  if (!role.people) return <p class={text.body}>Nadie tiene este rol.</p>;
  const isOne = role.people === 1;
  return (
    <>
      <p class={text.body}>
        {`${countText(role.people, "persona")} ${isOne ? "tiene este rol: lo pierde." : "tienen este rol: lo pierden."}`}
      </p>
      {users && (
        <ul class={styles.losers}>
          {users.map((user) => (
            <Loser key={user.email} role={role} user={user} />
          ))}
        </ul>
      )}
    </>
  );
};

export const DeleteRoleDialog = (): JSX.Element | null => {
  const store = useRoles();
  const role = store.deleting.value;
  if (!role) return null;
  const close = (): void => {
    store.deleting.value = null;
  };
  const foot = (
    <OverlayFoot back={{ onClick: close }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon="trash-2"
        isBusy={store.isSaving.value}
        onClick={() => void store.confirmDelete()}
      >
        Borrar el rol
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title={`Borrar el rol «${role.name}»`}
      icon="trash-2"
      isIconDesktopOnly
      foot={foot}
      width={440}
      onClose={close}
    >
      <WhoLoses role={role} />
    </Overlay>
  );
};
