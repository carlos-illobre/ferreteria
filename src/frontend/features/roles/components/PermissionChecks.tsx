// CU-19 RF-US-15 RF-US-16 RF-US-32
import type { JSX } from "preact";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import { GroupHead, Notice } from "@modules/ui-kit/client/ui/index";
import { addingLock } from "../addingLock";
import type { OfferedGroup } from "../permissionMarks";
import { useRoles } from "../useRoles";
import { PermissionCheck } from "./PermissionCheck";
import styles from "./PermissionChecks.module.css";

const Group = ({ group }: { group: OfferedGroup }): JSX.Element => {
  const store = useRoles();
  const marked = store.draft.value.permissions;
  // What the role already has may stay, or go and come back; anything else, only if the one signed in may put it in a role.
  const had = store.opened.value?.permissions ?? [];
  const outOfReach = (one: PermissionDeclaration): string | null =>
    marked.includes(one.id) || had.includes(one.id) ? null : addingLock(one);
  const count = group.permissions.filter(({ id }) => marked.includes(id)).length;
  return (
    <section class={styles.group}>
      <GroupHead class={styles.head}>
        <span>{group.name}</span>
        {group.permissions.length > 1 && (
          <span class={styles.count}>{`${count} de ${group.permissions.length}`}</span>
        )}
      </GroupHead>
      {group.permissions.map((permission) => (
        <PermissionCheck
          key={permission.id}
          permission={permission}
          isChecked={marked.includes(permission.id)}
          neededBy={store.marks.neededBy(marked, permission.id)}
          outOfReach={outOfReach(permission)}
          onChange={(isOn) => store.toggle(permission.id, isOn)}
        />
      ))}
    </section>
  );
};

// What the role lets do, by screen; marking one marks what it needs (RF-US-16). A role may have none.
export const PermissionChecks = (): JSX.Element => {
  const store = useRoles();
  const marked = store.draft.value.permissions.length;
  return (
    <div class={styles.checks}>
      <h3 class={styles.title}>
        Qué puede hacer quien tiene este rol
        <span
          class={styles.total}
        >{`${marked} de ${store.marks.offered.flatMap((g) => g.permissions).length} permisos`}</span>
      </h3>
      {marked === 0 && (
        <Notice tone="neutral" icon="info" isInline>
          Sin permisos: quien tenga este rol no va a poder hacer nada hasta que marques algo.
        </Notice>
      )}
      <div class={styles.groups}>
        {store.marks.offered.map((group) => (
          <Group key={group.name} group={group} />
        ))}
      </div>
    </div>
  );
};
