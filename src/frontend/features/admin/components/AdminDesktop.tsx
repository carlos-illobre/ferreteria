// CU-02 RF-CF-02 RF-US-01 CU-19
import type { JSX } from "preact";
import { Columns } from "@lib/ui/index";
import { useAdmin } from "../useAdmin";
import { ParamsCard } from "./ParamsCard";
import { UsersCard } from "./UsersCard";
import styles from "./AdminDesktop.module.css";

// The computer: the parameters on the left; who may sign in on the right. Without the parameters (ADR-0047 §3),
// who may sign in alone.
export const AdminDesktop = (): JSX.Element =>
  useAdmin().hasParams ? (
    <Columns side={<UsersCard />} sideWidth="380px" gap="s5" class={styles.adm}>
      <ParamsCard />
    </Columns>
  ) : (
    <div class={styles.usersOnly}>
      <UsersCard />
    </div>
  );
