// CU-02 RF-CF-02 RF-US-01
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ActionBar, Button, Icon } from "@lib/ui/index";
import { useAdmin } from "../useAdmin";
import { AddUserSheet } from "./AddUserSheet";
import { ParamGroupBody } from "./ParamGroupBody";
import { UserList } from "./UserList";
import { AllCan } from "./UsersCard";
import text from "./adminText.module.css";
import styles from "./AdminPhone.module.css";

// Add an account, discard the changes or save them, at hand above the bottom bar.
const Bar = ({ onAdd }: { onAdd: () => void }): JSX.Element => {
  const admin = useAdmin();
  const count = admin.changed.value.length;
  return (
    <ActionBar>
      <Button variant="soft" size="lg" onClick={onAdd}>
        <Icon name="user-plus" />
        Agregar
      </Button>
      <Button
        variant="plain"
        size="lg"
        isIcon
        class={styles.undo}
        label="Descartar los cambios"
        isDisabled={!count}
        onClick={admin.discard}
      >
        <Icon name="rotate-ccw" />
      </Button>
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

// The phone: no group tabs; each group is a card with its title, one under the other (admin.html).
export const AdminPhone = (): JSX.Element => {
  const admin = useAdmin();
  const [isAdding, setIsAdding] = useState(false);
  return (
    <div class={styles.stack}>
      <div>
        {admin.data.groups.map((group) => (
          <div key={group.id}>
            <h2 class={`${text.section} ${styles.groupTitle}`}>{group.name}</h2>
            <div class={styles.card}>
              <ParamGroupBody group={group} />
            </div>
          </div>
        ))}
      </div>
      <h2 class={`${text.section} ${styles.usersTitle}`}>Quién puede entrar</h2>
      <UserList />
      <AllCan />
      <Bar onAdd={() => setIsAdding(true)} />
      {isAdding && <AddUserSheet onClose={() => setIsAdding(false)} />}
    </div>
  );
};
