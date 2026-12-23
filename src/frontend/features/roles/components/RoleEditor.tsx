// CU-19 RF-US-16 RF-US-17
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Card, CardBody, Pill } from "@modules/ui-kit/client/ui/index";
import { useRoles } from "../useRoles";
import { RoleBody } from "./RoleBody";
import { RoleFoot } from "./RoleFoot";
import styles from "./RoleEditor.module.css";

const Head = (): JSX.Element => {
  const role = useRoles().opened.value;
  return (
    <div class={styles.head}>
      <h2 class={styles.title}>{role ? role.name : "Nuevo rol"}</h2>
      {role && (
        <Pill tone={role.people ? "brand" : "neutral"} icon="users">
          {role.people ? countText(role.people, "persona") : "Nadie"}
        </Pill>
      )}
    </div>
  );
};

// The computer: the open role beside the list, its foot always at hand; a new one pops in.
export const RoleEditor = (): JSX.Element => {
  const store = useRoles();
  return (
    <Card key={store.openId.value} head={<Head />} isFill isPop class={styles.editor}>
      <CardBody isScroll gap="s4">
        <RoleBody />
      </CardBody>
      <RoleFoot />
    </Card>
  );
};
