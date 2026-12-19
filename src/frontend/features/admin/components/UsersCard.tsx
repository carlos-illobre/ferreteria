// CU-01 RF-US-01 RF-US-11
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Card, Help, Icon, Input, LinkButton } from "@lib/ui/index";
import { useAdmin } from "../useAdmin";
import { UserList } from "./UserList";
import styles from "./UsersCard.module.css";

// CU-19: with roles, each person does what their roles let; before them, everyone could do everything.
const UsersHelp = (): JSX.Element => (
  <Help title="Los correos autorizados" width={340}>
    <p>Solo pueden entrar las cuentas de Google de esta lista.</p>
    {useAdmin().roles.length ? (
      <p>
        Cada persona hace <b>lo que permiten sus roles</b>. Para cambiarlos, tocá la <b>llave</b> de su
        renglón. Un correo nuevo entra sin roles.
      </p>
    ) : (
      <p>
        <b>Todos pueden hacer todo</b>, también agregar o quitar correos.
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
    const isAdded = admin.addUser(email.trim());
    setIsInvalid(!isAdded);
    if (isAdded) setEmail("");
  };
  return (
    <div class={styles.add}>
      <Input
        value={email}
        placeholder="correo@gmail.com"
        label="Correo"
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

// What the people of the list may do: what their roles let (CU-19), or, before roles, everything.
export const AllCan = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <div class={styles.allCan}>
      <Icon name="users" />
      {useAdmin().roles.length ? (
        <span>
          Cada persona hace lo que permiten sus roles. Los roles se arman en{" "}
          <LinkButton onClick={() => navigate("/roles")}>Roles</LinkButton>.
        </span>
      ) : (
        <span>
          Todos los de la lista pueden hacer todo: vender, contar, cambiar estos números y agregar o quitar
          correos.
        </span>
      )}
    </div>
  );
};

// Who may sign in; with only the SuperAdministrador's permissions, the list alone (ADR-0047 §3).
export const UsersCard = (): JSX.Element => (
  <Card title="Quién puede entrar" help={<UsersHelp />} isPop delay={60} class={styles.users}>
    {useAdmin().hasParams && <AddRow />}
    <UserList class={styles.list} />
    <AllCan />
  </Card>
);
