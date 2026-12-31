// CU-01 RF-US-01 RF-US-11, CU-19 RF-US-18 RF-US-21 RF-US-22 RF-US-38
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { ActionBar, Button, Columns, MoreBelow, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { AccessFollow } from "./components/AccessFollow";
import { AddUserSheet } from "./components/AddUserSheet";
import { AdminTab } from "./components/AdminTab";
import { UserList } from "./components/UserList";
import { UserAccessCard } from "./components/UserAccessCard";
import { UserAccessPage } from "./components/UserAccessPage";
import { AllCan, UsersCard } from "./components/UsersCard";
import { keptPerson } from "./keptPerson";
import { useAdmin } from "./useAdmin";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./UsersScreen.module.css";

// The notices by permission go first, in sight without scrolling (ADR-0047 §9).
const Notices = (): JSX.Element => <PermissionNotices notices={useAdmin().notices} place="users" />;

// Add an account, at hand above the bottom bar: it asks for the address in a sheet.
const AddAccount = (): JSX.Element => {
  const [isAdding, setIsAdding] = useState(false);
  return (
    <ActionBar>
      <Button variant="soft" size="lg" icon="user-plus" class={styles.grow} onClick={() => setIsAdding(true)}>
        Agregar
      </Button>
      {isAdding && <AddUserSheet onClose={() => setIsAdding(false)} />}
    </ActionBar>
  );
};

const Phone = (): JSX.Element => (
  <Stack>
    <Notices />
    <h2 class={text.section}>Quién puede entrar</h2>
    <UserList />
    <AllCan />
    {canDo("users.manage") && <AddAccount />}
    <UserAccessPage />
  </Stack>
);

// What the chosen person can do goes beside the list, which stays at hand to go on to another one.
const Desktop = (): JSX.Element => {
  const { opened } = useAdmin().userAccess;
  return (
    <div class={styles.desktop}>
      <div class={styles.notices}>
        <Notices />
      </div>
      <MoreBelow over="page" />
      <Columns
        side={opened.value && <UserAccessCard user={opened.value} />}
        sideWidth="minmax(0, 1.35fr)"
        gap="s5"
        class={styles.columns}
      >
        <UsersCard />
      </Columns>
    </div>
  );
};

const Users = (): JSX.Element => {
  const { userAccess } = useAdmin();
  // Opened again on the same screen (RF-US-24), the same person comes back.
  useEffect(() => {
    const { pathname } = location;
    return () => keptPerson.leave(userAccess.opened.value?.id ?? null, location.pathname === pathname);
  }, [userAccess]);
  const user = userAccess.opened.value;
  return (
    <>
      {user && <AccessFollow id={user.id} />}
      {useViewport().isPhone.value ? <Phone /> : <Desktop />}
    </>
  );
};

// Usuarios: who may sign in and what each one may do.
export const UsersScreen = (): JSX.Element => (
  <AdminTab>
    <Users />
  </AdminTab>
);
