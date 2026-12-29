// CU-02 RF-CF-02 RF-US-01 CU-19 RF-US-22
import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { ActionBar, Button, Card, Stack } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { DiscardButton } from "@domain/DiscardButton/DiscardButton";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { paramGroupsHere } from "../shownParamGroups";
import { useAdmin } from "../useAdmin";
import { AddUserSheet } from "./AddUserSheet";
import { AiExamplesPart } from "./AiExamplesPart";
import { AuditKeepingCard } from "./AuditKeepingCard";
import { ParamGroupBody } from "./ParamGroupBody";
import { PUBLIC_GROUP, PublicDataBlock } from "./PublicDataBlock";
import { UserList } from "./UserList";
import { AllCan } from "./UsersCard";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AdminPhone.module.css";

// Discard the changes or save them.
const ParamsButtons = (): JSX.Element => {
  const admin = useAdmin();
  const count = admin.pendingCount.value;
  return (
    <>
      <DiscardButton
        variant="plain"
        size="lg"
        isIcon
        icon="rotate-ccw"
        label="Descartar los cambios"
        class={styles.apart}
        isDisabled={!count}
        hasChanges={count > 0}
        onDiscard={admin.discard}
      />
      <Button
        variant="primary"
        size="lg"
        class={styles.grow}
        isDisabled={!count || admin.hasInvalid.value}
        isBusy={admin.isSaving.value}
        onClick={admin.save}
      >
        Guardar
      </Button>
    </>
  );
};

// Add an account: «Agregar» asks for the address in a sheet; alone, across the bar.
const AddAccount = ({ isAlone }: { isAlone: boolean }): JSX.Element => {
  const [isAdding, setIsAdding] = useState(false);
  return (
    <>
      <Button
        variant="soft"
        size="lg"
        icon="user-plus"
        class={isAlone ? styles.grow : undefined}
        onClick={() => setIsAdding(true)}
      >
        Agregar
      </Button>
      {isAdding && <AddUserSheet onClose={() => setIsAdding(false)} />}
    </>
  );
};

// RF-US-01 RF-US-22: adding an account asks for «Autorizar correos».
const useCanAdd = (): boolean => useAdmin().hasUsers && canDo("users.manage");

// Add an account, discard the changes or save them, at hand above the bottom bar.
const Bar = (): JSX.Element | null => {
  const canAdd = useCanAdd();
  const { hasParams } = useAdmin();
  if (!canAdd && !hasParams) return null;
  return (
    <ActionBar>
      {canAdd && <AddAccount isAlone={!hasParams} />}
      {hasParams && <ParamsButtons />}
    </ActionBar>
  );
};

// Who may sign in, with what their roles let.
const Users = ({ hasTitle }: { hasTitle: boolean }): JSX.Element => (
  <>
    {hasTitle && <h2 class={`${text.section} ${styles.usersTitle}`}>Quién puede entrar</h2>}
    <UserList />
    <AllCan />
  </>
);

// «Datos públicos» (ADR-0049 §4): one more group card, when the server sends them.
const PublicGroup = (): JSX.Element | null => {
  if (!useAdmin().hasPublic) return null;
  return (
    <div>
      <h2 class={`${text.section} ${styles.groupTitle}`}>{PUBLIC_GROUP.name}</h2>
      <Card class={styles.card}>
        <PublicDataBlock />
      </Card>
    </div>
  );
};

// Each group of parameters is a card with its title, one under the other.
const Params = (): JSX.Element => (
  <div class={styles.groups}>
    {paramGroupsHere.map((group) => (
      <div key={group.id}>
        <h2 class={`${text.section} ${styles.groupTitle}`}>{group.name}</h2>
        <Card class={styles.card}>
          <ParamGroupBody group={group} />
        </Card>
      </div>
    ))}
    <PublicGroup />
  </div>
);

// The phone: no group tabs; the parameters, then who may sign in, each only for whoever may see it (ADR-0047 §3).
// The notices by permission go first, in sight without scrolling (ADR-0047 §9); the copies (CU-20), handed in
// by the app, before who may sign in.
export const AdminPhone = ({ backups }: { backups: ComponentChildren }): JSX.Element => {
  const { hasParams, hasUsers, notices } = useAdmin();
  return (
    <Stack>
      <PermissionNotices notices={notices} place="users" />
      <AiExamplesPart />
      {hasParams && <Params />}
      {backups}
      <AuditKeepingCard />
      {hasUsers && <Users hasTitle={hasParams} />}
      <Bar />
    </Stack>
  );
};
