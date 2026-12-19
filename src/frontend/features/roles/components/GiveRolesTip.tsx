// CU-19 RF-US-18
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Icon, LinkButton } from "@lib/ui/index";
import styles from "./RolesLayout.module.css";

// Where the roles are given to each person: Administración.
export const GiveRolesTip = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <div class={styles.tip}>
      <Icon name="users" />
      <span>
        Cada persona recibe sus roles en{" "}
        <LinkButton onClick={() => navigate("/admin")}>Administración</LinkButton>.
      </span>
    </div>
  );
};
