// CU-02 RF-CF-02 RF-US-01 CU-19
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ActionBar, Button, Card, Stack } from "@lib/ui/index";
import { paramGroups } from "@shared/admin/paramGroups";
import { useAdmin } from "../useAdmin";
import { AddUserSheet } from "./AddUserSheet";
import { ParamGroupBody } from "./ParamGroupBody";
import { UserList } from "./UserList";
import { AllCan } from "./UsersCard";
import text from "@lib/theme/text.module.css";
import styles from "./AdminPhone.module.css";

// Add an account, discard the changes or save them, at hand above the bottom bar.
const Bar = ({ onAdd }: { onAdd: () => void }): JSX.Element => {
  const admin = useAdmin();
  const count = admin.changed.value.length;
  return (
    <ActionBar>
      <Button variant="soft" size="lg" icon="user-plus" onClick={onAdd}>
        Agregar
      </Button>
      <Button
        variant="plain"
        size="lg"
        isIcon
        icon="rotate-ccw"
        label="Descartar los cambios"
        isDisabled={!count}
        onClick={admin.discard}
      />
      <Button
        variant="primary"
        size="lg"
        class={styles.grow}
        isDisabled={!count || admin.invalid.value.length > 0}
        isBusy={admin.isSaving.value}
        onClick={admin.save}
      >
        Guardar
      </Button>
    </ActionBar>
  );
};

// ADR-0047 §3: without the parameters, who may sign in alone.
const UsersOnly = (): JSX.Element => (
  <Stack>
    <UserList />
    <AllCan />
  </Stack>
);

// The phone: no group tabs; each group is a card with its title, one under the other.
export const AdminPhone = (): JSX.Element => {
  const [isAdding, setIsAdding] = useState(false);
  if (!useAdmin().hasParams) return <UsersOnly />;
  return (
    <Stack>
      <div class={styles.groups}>
        {paramGroups.map((group) => (
          <div key={group.id}>
            <h2 class={`${text.section} ${styles.groupTitle}`}>{group.name}</h2>
            <Card class={styles.card}>
              <ParamGroupBody group={group} />
            </Card>
          </div>
        ))}
      </div>
      <h2 class={`${text.section} ${styles.usersTitle}`}>Quién puede entrar</h2>
      <UserList />
      <AllCan />
      <Bar onAdd={() => setIsAdding(true)} />
      {isAdding && <AddUserSheet onClose={() => setIsAdding(false)} />}
    </Stack>
  );
};
