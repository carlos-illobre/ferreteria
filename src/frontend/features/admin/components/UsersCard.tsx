// CU-01 RF-US-01 RF-US-11
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Card, Help, Icon, Input } from "@lib/ui/index";
import { useAdmin } from "../useAdmin";
import { UserList } from "./UserList";
import styles from "./UsersCard.module.css";

const UsersHelp = (): JSX.Element => (
  <Help title="Los correos autorizados" width={340}>
    <p>Solo pueden entrar las cuentas de Google de esta lista.</p>
    <p>
      <b>Todos pueden hacer todo</b>, también agregar o quitar correos.
    </p>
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

export const AllCan = (): JSX.Element => (
  <div class={styles.allCan}>
    <Icon name="users" />
    <span>
      Todos los de la lista pueden hacer todo: vender, contar, cambiar estos números y agregar o quitar
      correos.
    </span>
  </div>
);

// Who may sign in.
export const UsersCard = (): JSX.Element => (
  <Card title="Quién puede entrar" help={<UsersHelp />} isPop delay={60} class={styles.users}>
    <AddRow />
    <UserList class={styles.list} />
    <AllCan />
  </Card>
);
