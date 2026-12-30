// CU-19 RF-US-18 RF-US-22
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Icon, LinkButton } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { tabPermissions } from "@shared/admin/tabPermissions";
import { useRoles } from "../useRoles";
import styles from "./RolesLayout.module.css";

// Where the roles are given to each person: the tab Usuarios of Administración, a link for whoever may open it.
export const GiveRolesTip = (): JSX.Element => {
  const navigate = useNavigate();
  const admin = canDo(...tabPermissions.users) ? (
    <>
      la pestaña <LinkButton onClick={() => navigate("/users")}>Usuarios</LinkButton>
    </>
  ) : (
    "Administración"
  );
  return (
    <div class={styles.tip}>
      <Icon name="users" />
      <span>
        {useRoles().users.value
          ? "Para ver todos los roles de una persona, andá a "
          : "Cada persona recibe sus roles en "}
        {admin}.
      </span>
    </div>
  );
};
