// ADR-0049 §3.4: on the computer, the notices of the last changes of the keys, beside them.
import type { JSX } from "preact";
import { MoreBelow } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import type { PermissionNotice } from "@shared/notices/types";
import { securityLimits } from "@shared/security/securityLimits";
import styles from "./RecentChanges.module.css";

export const RecentChanges = ({ notices }: { notices: readonly PermissionNotice[] }): JSX.Element => (
  <>
    <div class={styles.changes}>
      <h2 class={text.section}>Cambios de los últimos {securityLimits.noticeDays} días</h2>
      <PermissionNotices notices={notices} place="secrets" />
    </div>
    <MoreBelow over="page" />
  </>
);
