// CU-19 RF-US-16 RF-US-17 RF-US-22 RF-US-27
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { Role } from "@shared/roles/types";
import { canEditRole } from "../canEditRole";
import { useRoles } from "../useRoles";
import { FixedRoleNote } from "./FixedRoleNote";
import { PermissionChecks } from "./PermissionChecks";
import { PowerNote } from "./PowerNote";
import { RoleFields } from "./RoleFields";
import { RoleHolders } from "./RoleHolders";
import { RoleView } from "./RoleView";
import styles from "./RoleEditor.module.css";

// RF-US-27: what was being changed was not saved; the role shows as it is now.
const ChangedNotice = (): JSX.Element => (
  <Notice tone="urgent" icon="circle-alert" isInline class={styles.changed}>
    Alguien cambió este rol mientras lo editabas. Mirá cómo quedó y volvé a hacer tu cambio.
  </Notice>
);

// A fixed role keeps its name and description; a role of the business, its fields.
const Head = ({ role }: { role: Role | null }): JSX.Element =>
  role?.fixed ? (
    <>
      <FixedRoleNote role={role} />
      <p class={styles.about}>{role.description}</p>
    </>
  ) : (
    <>
      {role && <PowerNote role={role} />}
      <RoleFields />
    </>
  );

// The open role: its name and description (fixed ones keep theirs) and who has it and its permissions; one the person may not
// change (the SuperAdministrador, for everyone), only to read.
export const RoleBody = (): JSX.Element => {
  const store = useRoles();
  const role = store.opened.value;
  if (role && !canEditRole(role)) return <RoleView role={role} />;
  return (
    <>
      {store.wasChanged.value && <ChangedNotice />}
      <Head role={role} />
      {role && <RoleHolders role={role} />}
      <PermissionChecks />
    </>
  );
};
