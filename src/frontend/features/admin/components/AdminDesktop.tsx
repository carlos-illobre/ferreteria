// CU-02 RF-CF-02 RF-US-01 CU-19 RF-US-22
import type { JSX } from "preact";
import { Columns } from "@lib/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { BackupPart } from "../../backup/components/BackupPart";
import { useAdmin } from "../useAdmin";
import { ParamsCard } from "./ParamsCard";
import { UsersCard } from "./UsersCard";
import styles from "./AdminDesktop.module.css";

// The computer: the parameters on the left; who may sign in on the right. Each part only for whoever may see it
// (ADR-0047 §3): with one of them, that one alone, across the screen. The notices by permission go above who may
// sign in (ADR-0047 §9).
const Users = (): JSX.Element => (
  <div class={styles.users}>
    <PermissionNotices notices={useAdmin().notices} place="users" />
    <BackupPart />
    <UsersCard />
  </div>
);

export const AdminDesktop = (): JSX.Element => {
  const { hasParams, hasUsers } = useAdmin();
  if (hasParams && hasUsers) {
    return (
      <Columns side={<Users />} sideWidth="380px" gap="s5" class={styles.adm}>
        <ParamsCard />
      </Columns>
    );
  }
  return <div class={styles.alone}>{hasParams ? <ParamsCard /> : <Users />}</div>;
};
