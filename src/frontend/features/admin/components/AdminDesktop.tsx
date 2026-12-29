// CU-02 RF-CF-02 RF-US-01 CU-19 RF-US-22
import type { ComponentChildren, JSX } from "preact";
import { Columns, MoreBelow } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { useAdmin } from "../useAdmin";
import { AiExamplesPart } from "./AiExamplesPart";
import { AuditKeepingCard } from "./AuditKeepingCard";
import { ParamsCard } from "./ParamsCard";
import { UsersCard } from "./UsersCard";
import styles from "./AdminDesktop.module.css";

// The computer: the parameters on the left; who may sign in on the right. Each part only for whoever may see it
// (ADR-0047 §3): with one of them, that one alone, across the screen. The notices by permission go above who may
// sign in (ADR-0047 §9); the copies (CU-20), handed in by the app, between them: their permission is exclusive, so
// whoever has it also gets the list (backend/admin/adminParts.ts).
const Users = ({ backups }: { backups: ComponentChildren }): JSX.Element => (
  <>
    <div class={styles.users}>
      <PermissionNotices notices={useAdmin().notices} place="users" />
      <AiExamplesPart />
      {backups}
      <AuditKeepingCard />
      <UsersCard />
    </div>

    <MoreBelow over="page" />
  </>
);

export const AdminDesktop = ({ backups }: { backups: ComponentChildren }): JSX.Element => {
  const { hasParams, hasUsers } = useAdmin();
  if (hasParams && hasUsers) {
    return (
      <Columns side=<Users backups={backups} /> sideWidth="380px" gap="s5" class={styles.adm}>
        <ParamsCard />
      </Columns>
    );
  }
  if (!hasParams)
    return (
      <div class={styles.alone}>
        <Users backups={backups} />
      </div>
    );
  // RF-GE-10: without who may sign in, the photos for the AI test go above the parameters.
  return (
    <div class={`${styles.alone} ${styles.withPhotos}`}>
      <AiExamplesPart />
      <ParamsCard />
    </div>
  );
};
