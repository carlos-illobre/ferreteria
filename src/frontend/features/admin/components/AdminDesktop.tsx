// CU-02 RF-CF-02 RF-US-01
import type { JSX } from "preact";
import { ParamsCard } from "./ParamsCard";
import { UsersCard } from "./UsersCard";
import styles from "./AdminDesktop.module.css";

// The computer: the parameters on the left; who may sign in on the right.
export const AdminDesktop = (): JSX.Element => (
  <div class={styles.adm}>
    <ParamsCard />
    <UsersCard />
  </div>
);
