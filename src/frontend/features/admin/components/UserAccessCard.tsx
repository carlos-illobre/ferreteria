// CU-19 RF-US-38
import type { JSX } from "preact";
import { Button, Card, CardBody } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import { accessWords } from "../accessWords";
import { useAdmin } from "../useAdmin";
import { AccessList } from "./AccessList";
import { AccessTop } from "./AccessTop";
import styles from "./UserAccess.module.css";

const Head = ({ user }: { user: AuthorizedUser }): JSX.Element => (
  <>
    <h2 class={styles.title}>{accessWords(user.isYou).title}</h2>
    <Button
      variant="plain"
      size="sm"
      isIcon
      icon="x"
      label="Cerrar"
      tip="Cerrar"
      onClick={useAdmin().userAccess.close}
    />
  </>
);

// The computer: beside the list. Who it is, their roles and the filters stay in sight; the permissions go on under them.
export const UserAccessCard = ({ user }: { user: AuthorizedUser }): JSX.Element => {
  const access = useAdmin().userAccess.access.value;
  return (
    <Card key={user.email} tag="section" head={<Head user={user} />} isFill isPop class={styles.card}>
      <div class={styles.top}>
        <AccessTop user={user} access={access} />
      </div>
      <CardBody isScroll gap="s4">
        {access && <AccessList user={user} access={access} />}
      </CardBody>
    </Card>
  );
};
