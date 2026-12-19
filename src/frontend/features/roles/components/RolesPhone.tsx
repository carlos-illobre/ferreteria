// CU-19 RF-US-16 RF-US-17 RF-US-26
import type { JSX } from "preact";
import { ActionBar, Button, Stack } from "@lib/ui/index";
import { NEW_ROLE } from "../createRoles";
import { useRoles } from "../useRoles";
import { AtMaxNotice, RoleList } from "./RoleList";
import { RolePage } from "./RolePage";
import styles from "./RolesLayout.module.css";

// The phone: the roles in a list, «Nuevo rol» at hand; a role opens in its page.
export const RolesPhone = (): JSX.Element => {
  const store = useRoles();
  const startNew = (): void => {
    store.open(NEW_ROLE);
    store.isPageOpen.value = true;
  };
  return (
    <Stack>
      <AtMaxNotice />
      <RoleList />
      {!store.isAtMax.value && (
        <ActionBar>
          <Button variant="primary" size="lg" icon="plus" class={styles.grow} onClick={startNew}>
            Nuevo rol
          </Button>
        </ActionBar>
      )}
      <RolePage />
    </Stack>
  );
};
