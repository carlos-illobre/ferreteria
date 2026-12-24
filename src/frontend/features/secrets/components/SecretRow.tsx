// RF-CF-16 ADR-0049 §3.1 §3.6: one secret, never its value: loaded on a day, only in the server's configuration, or
// missing; with what can be done to it. RF-LP-02 (S3 SRV-2): the GitHub key shows the requests' project it works on,
// and asks for it first.
import type { JSX } from "preact";
import { Button, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { secretLooks } from "../secretLooks";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { shopTime } from "@shared/shopHours/shopTime";
import type { SecretShown } from "@shared/secrets/types";
import { IssuesRepoLine, type IssuesRepoLineProps } from "./IssuesRepoLine";
import styles from "./SecretRow.module.css";

export interface SecretRowProps {
  secret: SecretShown;
  // RF-LP-02: the project the GitHub key is tested against and works on; only that key has one.
  project: IssuesRepoLineProps | null;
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

const Actions = ({ secret, onLoad, onDelete }: SecretRowProps): JSX.Element => {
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
const About = ({ secret, project }: Pick<SecretRowProps, "secret" | "project">): JSX.Element => {
  const look = secretLooks[secret.id];
  return (
    <div class={styles.text}>
      <span class={styles.name}>{look.name}</span>
      <span class={styles.use}>{look.use}</span>
      <span class={styles.state}>
        <StatePill secret={secret} />
        {secret.state === "missing" && <span class={styles.without}>{look.without}</span>}
      </span>
      {project && <IssuesRepoLine {...project} />}
    </div>
  );
};

export const SecretRow = (props: SecretRowProps): JSX.Element => {
  const { secret } = props;
  // RF-LP-02: the GitHub key is tested against the project, so without one it cannot be loaded yet.
  const isWaiting = props.project?.repo === null && secret.state === "missing";
  return (
    <div class={styles.row}>
      <Tile icon={secretLooks[secret.id].icon} tone={secret.state === "missing" ? "muted" : "brand"} />
      <About secret={secret} project={props.project} />
      {!isWaiting && (
        <div class={styles.actions}>
          <Actions {...props} />
        </div>
      )}
    </div>
  );
};
