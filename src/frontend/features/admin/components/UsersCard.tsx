// CU-01 RF-US-01 RF-US-11 RF-US-22 RF-US-34
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Card, Help, Icon, LinkButton } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { permissions as rolesPermissions } from "@shared/roles/permissions";
import { useAdmin } from "../useAdmin";
import { AddressField } from "./AddressField";
import { UserList } from "./UserList";
import styles from "./UsersCard.module.css";

// CU-19: each person does what their roles let; whoever may change them has the key of their row.
const UsersHelp = (): JSX.Element => (
  <Help title="Los correos autorizados" width={340}>
    <p>Solo pueden entrar las cuentas de Google de esta lista.</p>
    <p>
      Cada persona hace <b>lo que permiten sus roles</b>. Para cambiarlos, tocá la <b>llave</b> de su renglón.
      Un correo nuevo entra sin roles.
    </p>
    {canDo("users.access") && (
      <p>
        Para ver <b>qué puede hacer</b> y qué no, tocá a la persona.
      </p>
    )}
    <p>
      Para quitar a alguien, tocá <b>Quitar el acceso</b> en su renglón: se le cierran las sesiones.
    </p>
    <p>Tu propio correo no se puede quitar: así siempre queda alguien que puede entrar.</p>
  </Help>
);

// Write the address and add it; a wrong one is marked and said.
const AddRow = (): JSX.Element => {
  const admin = useAdmin();
  const [email, setEmail] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const add = (): void => {
    const isAdded = admin.addUser(email);
    setIsInvalid(!isAdded);
    if (isAdded) setEmail("");
  };
  return (
    <div class={styles.add}>
      <AddressField
        value={email}
        label="Correo"
        isMain
        isInvalid={isInvalid}
        onInput={setEmail}
        onEnter={add}
      />
      <Button variant="soft" icon="user-plus" onClick={add}>
        Agregar
      </Button>
    </div>
  );
};

// What the people of the list may do: what their roles let (CU-19); the link to Roles, for whoever may open it.
export const AllCan = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <div class={styles.allCan}>
      <Icon name="users" />
      <span>
        {canDo(...rolesPermissions.map(({ id }) => id)) ? (
          <>
            Cada persona hace lo que permiten sus roles. Los roles se arman en{" "}
            <LinkButton onClick={() => navigate("/roles")}>Roles</LinkButton>.
          </>
        ) : (
          "Cada persona hace lo que permiten sus roles."
        )}
        {canDo("users.access") && " Tocá a una persona para ver qué puede hacer y qué no."}
      </span>
    </div>
  );
};

// Who may sign in; adding an account, only with «Autorizar correos» (RF-US-22).
export const UsersCard = (): JSX.Element => (
  <Card title="Quién puede entrar" help={<UsersHelp />} isPop delay={60} class={styles.users}>
    {canDo("users.manage") && <AddRow />}
    <UserList class={styles.list} />
    <AllCan />
  </Card>
);
