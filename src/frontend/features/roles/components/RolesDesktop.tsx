// CU-19 RF-US-16 RF-US-17 RF-US-26
import type { JSX } from "preact";
import { Columns } from "@modules/ui-kit/client/ui/index";
import { GiveRolesTip } from "./GiveRolesTip";
import { AtMaxNotice, RoleList } from "./RoleList";
import { RoleEditor } from "./RoleEditor";
import { RolesHeadActions } from "./RolesHeadActions";
import styles from "./RolesLayout.module.css";

const RolesSide = (): JSX.Element => (
  <div class={styles.side}>
    <AtMaxNotice />
    <RoleList class={styles.items} />
    <GiveRolesTip />
  </div>
);

// The computer: the roles on the left; the open one, to change, on the right.
export const RolesDesktop = (): JSX.Element => (
  <>
    <RolesHeadActions />
    <Columns side={<RolesSide />} sideWidth="360px" isSideFirst gap="s5" class={styles.roles}>
      <RoleEditor />
    </Columns>
  </>
);
