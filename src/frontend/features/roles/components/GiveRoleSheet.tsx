// CU-19 RF-US-36 RF-US-29: choosing who gets the open role, among those who can enter, lack it and may be given it.
import type { JSX } from "preact";
import { List, Notice, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { confirmNoteOf } from "@domain/RoleGiving/confirmNoteOf";
import { roleCandidates } from "../roleCandidates";
import { useRoles } from "../useRoles";
import { PersonItem } from "./PersonItem";
import styles from "./RoleHolders.module.css";

export const GiveRoleSheet = (): JSX.Element | null => {
  const store = useRoles();
  const role = store.opened.value;
  if (!store.isGiving.value || !role) return null;
  const users = roleCandidates(store.users.value ?? [], role);
  const confirmNote = users.map((user) => confirmNoteOf(user, [{ role, isGiven: true }])).find(Boolean);
  const close = (): void => {
    store.isGiving.value = false;
  };
  return (
    <Overlay
      title={`Dar el rol «${role.name}»`}
      subtitle="Tocá a la persona y queda dado"
      icon="user-plus"
      foot={<OverlayFoot back={{ onClick: close }} />}
      onClose={close}
    >
      <div class={styles.holders}>
        <List>
          {users.map((user) => (
            <PersonItem key={user.email} user={user} onClick={() => store.give(user)} />
          ))}
        </List>
        {confirmNote && (
          <Notice tone="info" icon="shield-check" isInline>
            {confirmNote}
          </Notice>
        )}
      </div>
    </Overlay>
  );
};
