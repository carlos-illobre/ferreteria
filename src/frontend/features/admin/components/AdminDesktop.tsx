// CU-02 RF-CF-02 RF-US-01
import type { JSX } from "preact";
import { Columns } from "@lib/ui/index";
import { ParamsCard } from "./ParamsCard";
import { UsersCard } from "./UsersCard";
import styles from "./AdminDesktop.module.css";

// The computer: the parameters on the left; who may sign in on the right.
export const AdminDesktop = (): JSX.Element => (
  <Columns side={<UsersCard />} sideWidth="380px" gap="s5" class={styles.adm}>
    <ParamsCard />
  </Columns>
);
