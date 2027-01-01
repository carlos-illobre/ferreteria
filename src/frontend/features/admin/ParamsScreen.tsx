// CU-02 RF-CF-02 RF-CF-03 RF-CF-04 RF-GE-13, CU-20, CU-21 RF-AU-15
import type { ComponentChildren, JSX } from "preact";
import { Card, Columns, MoreBelow, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { AdminTab } from "./components/AdminTab";
import { AiExamplesPart } from "./components/AiExamplesPart";
import { AuditKeepingCard } from "./components/AuditKeepingCard";
import { ParamsCard } from "./components/ParamsCard";
import { useAdmin } from "./useAdmin";
import styles from "./ParamsScreen.module.css";

// ADR-0047 §9: the years of the activity lowered.
const Notices = (): JSX.Element => <PermissionNotices notices={useAdmin().notices} place="activity" />;

const hasSystem = (): boolean => canDo("backups.manage", "audit.manage");

// The copies (CU-20), handed in by the app, and how long the activity is kept, each only with its permission.
const System = ({ backups }: { backups: ComponentChildren }): JSX.Element | null =>
  hasSystem() ? (
    <div class={styles.system} data-system tabIndex={-1}>
      <Card isPop delay={60}>
        {backups}
        <AuditKeepingCard />
      </Card>
    </div>
  ) : null;

const Desktop = ({ backups }: { backups: ComponentChildren }): JSX.Element => {
  const { hasParams } = useAdmin();
  const side = (
    <>
      <div class={styles.side}>
        <AiExamplesPart />
        <Notices />
        <System backups={backups} />
      </div>
      <MoreBelow over="page" />
    </>
  );
  if (!hasParams) return <div class={styles.alone}>{side}</div>;
  if (hasSystem())
    return (
      <Columns side={side} sideWidth="380px" gap="s5" class={styles.columns}>
        <ParamsCard />
      </Columns>
    );
  return (
    <div class={styles.main}>
      <AiExamplesPart />
      <ParamsCard />
    </div>
  );
};

// The notices first, in sight without scrolling.
const Phone = ({ backups }: { backups: ComponentChildren }): JSX.Element => (
  <Stack isOneColumn>
    <Notices />
    <AiExamplesPart />
    {useAdmin().hasParams && <ParamsCard />}
    <System backups={backups} />
  </Stack>
);

// Parámetros: every number the app works with, for everyone, and beside them the copies and the activity; each part only
// for whoever may see it (ADR-0047 §3). The copies come from the app (ADR-0008: a feature never imports another).
export const ParamsScreen = ({ backups }: { backups?: ComponentChildren }): JSX.Element => (
  <AdminTab>
    {useViewport().isPhone.value ? <Phone backups={backups} /> : <Desktop backups={backups} />}
  </AdminTab>
);
