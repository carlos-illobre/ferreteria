// RF-CF-16 ADR-0049 §3.1 §3.6: one secret, never its value: loaded on a day, only in the server's configuration, or
// missing; with what can be done to it. RF-LP-02: the GitHub key asks for the requests' project first.
import type { JSX } from "preact";
import { Button, LinkButton, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { secretLooks } from "../secretLooks";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { shopTime } from "@shared/shopHours/shopTime";
import type { SecretShown } from "@shared/secrets/types";
import styles from "./SecretRow.module.css";

export interface SecretRowProps {
  secret: SecretShown;
  // RF-LP-02: the GitHub key is tested against the project, so without one it cannot be loaded yet.
  isWaitingRepo: boolean;
  onLoad: () => void;
  onDelete: () => void;
}

const StatePill = ({ secret }: { secret: SecretShown }): JSX.Element => {
  if (secret.state === "loaded")
    return (
      <Pill size="sm" tone="success" icon="circle-check">
        {`Cargada el ${dayMonthYear(shopTime.dayOf(new Date(secret.loadedAt)))}`}
      </Pill>
    );
  if (secret.state === "server")
    return (
      <Pill size="sm" tone="neutral" icon="lock">
        Está en la configuración del servidor
      </Pill>
    );
  return (
    <Pill size="sm" tone="urgent" icon="circle-alert">
      Sin cargar
    </Pill>
  );
};

// RF-LP-02: where the project is loaded, for whoever may change it.
const RepoFirst = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <p class={styles.first}>
      Primero hay que cargar el proyecto de GitHub de los pedidos, en Administración, en la pestaña Datos
      públicos de Parámetros.
      {canDo("params.edit") && (
        <>
          {" "}
          <LinkButton onClick={() => navigate("/admin")}>Ir a Administración</LinkButton>
        </>
      )}
    </p>
  );
};

const Actions = ({ secret, onLoad, onDelete }: Omit<SecretRowProps, "isWaitingRepo">): JSX.Element => {
  if (secret.state === "missing")
    return (
      <Button variant="soft" icon="upload" onClick={onLoad}>
        Cargar
      </Button>
    );
  return (
    <>
      <Button variant="soft" icon="refresh-cw" onClick={onLoad}>
        Reemplazar
      </Button>
      {secret.state === "loaded" && (
        <Button variant="danger" icon="trash-2" onClick={onDelete}>
          Borrar
        </Button>
      )}
    </>
  );
};

// Its name, what it is for and its state; without it, what stops working.
const About = ({ secret, isWaiting }: { secret: SecretShown; isWaiting: boolean }): JSX.Element => {
  const look = secretLooks[secret.id];
  return (
    <div class={styles.text}>
      <span class={styles.name}>{look.name}</span>
      <span class={styles.use}>{look.use}</span>
      <span class={styles.state}>
        <StatePill secret={secret} />
        {secret.state === "missing" && <span class={styles.without}>{look.without}</span>}
      </span>
      {isWaiting && <RepoFirst />}
    </div>
  );
};

export const SecretRow = (props: SecretRowProps): JSX.Element => {
  const { secret } = props;
  const isWaiting = props.isWaitingRepo && secret.state === "missing";
  return (
    <div class={styles.row}>
      <Tile icon={secretLooks[secret.id].icon} tone={secret.state === "missing" ? "muted" : "brand"} />
      <About secret={secret} isWaiting={isWaiting} />
      {!isWaiting && (
        <div class={styles.actions}>
          <Actions {...props} />
        </div>
      )}
    </div>
  );
};
