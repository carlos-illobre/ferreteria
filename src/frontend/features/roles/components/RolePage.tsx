// CU-19 RF-US-16 RF-US-17
import type { JSX } from "preact";
import { Page } from "@modules/ui-kit/client/ui/index";
import { useRoles } from "../useRoles";
import { RoleBody } from "./RoleBody";
import { RoleFoot } from "./RoleFoot";

// A role on the phone: what the computer shows beside the list, in a page pushed from the side.
export const RolePage = (): JSX.Element | null => {
  const store = useRoles();
  if (!store.isPageOpen.value) return null;
  const role = store.opened.value;
  return (
    <Page
      title={role ? role.name : "Nuevo rol"}
      back="Roles"
      foot={<RoleFoot />}
      isStaggered
      onClose={() => (store.isPageOpen.value = false)}
    >
      <RoleBody />
    </Page>
  );
};
