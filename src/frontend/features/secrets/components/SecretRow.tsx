// RF-CF-16 ADR-0049 §3.1 §3.6: one secret, never its value: loaded on a day, only in the server's configuration, or
// missing; with what can be done to it. RF-LP-02 (S3 SRV-2): the GitHub key shows the requests' project it works on,
// and asks for it first. RF-CF-29: a key of the photos says how it ends.
import type { JSX } from "preact";
import { Button, LinkButton, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { secretLooks } from "../secretLooks";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { shopTime } from "@shared/shopHours/shopTime";
import type { SecretExpiry, SecretShown } from "@shared/secrets/types";
import { IssuesRepoLine, type IssuesRepoLineProps } from "./IssuesRepoLine";
import styles from "./SecretRow.module.css";

export interface SecretRowProps {
  secret: SecretShown;
  // RF-LP-02: the project the GitHub key is tested against and works on; only that key has one.
  project?: IssuesRepoLineProps;
  // Its button, when it is not the only key that may be loaded («Cargar»).
  loadText?: string;
  onLoad: () => void;
  onDelete: () => void;
  // RF-CF-27: how to renew it, if its service says when it expires.
  onRenew?: () => void;
}

const dayText = (instant: string): string => dayMonthYear(shopTime.dayOf(new Date(instant)));

const loadedText = (loadedAt: string, ending?: string): string =>
  ending ? `Termina en ${ending} · cargada el ${dayText(loadedAt)}` : `Cargada el ${dayText(loadedAt)}`;

const StatePill = ({ secret }: { secret: SecretShown }): JSX.Element | null => {
  // RF-CF-27: past its day it no longer works, whenever it was loaded.
  if (secret.expiry?.stage === "past") return null;
  if (secret.state === "loaded")
    return (
      <Pill size="sm" tone="success" icon="circle-check">
        {loadedText(secret.loadedAt, secret.ending)}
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

// RF-CF-27: the day it expires; near it, or past it, how to renew it.
const Expiry = ({
  expiry,
  onRenew,
}: {
  expiry: SecretExpiry;
  onRenew: (() => void) | undefined;
}): JSX.Element => {
  const day = dayText(expiry.at);
  if (expiry.stage === "far") return <Pill size="sm">{`Vence el ${day}`}</Pill>;
  const isPast = expiry.stage === "past";
  return (
    <>
      <Pill size="sm" tone={isPast ? "error" : "urgent"} icon="circle-alert">
        {isPast ? `Vencida el ${day}` : `Vence el ${day}`}
      </Pill>
      {onRenew && <LinkButton onClick={onRenew}>Cómo renovarla</LinkButton>}
    </>
  );
};

const Actions = ({ secret, loadText = "Cargar", onLoad, onDelete }: SecretRowProps): JSX.Element => {
  if (secret.state === "missing")
    return (
      <Button variant="soft" icon="upload" onClick={onLoad}>
        {loadText}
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

// Without it, or past its day, what it is for does not work.
const isOut = ({ state, expiry }: SecretShown): boolean => state === "missing" || expiry?.stage === "past";

// Its name, what it is for and its state; without it, or past its day, what stops working.
const About = ({ secret, project, onRenew }: SecretRowProps): JSX.Element => {
  const look = secretLooks[secret.id];
  const { expiry } = secret;
  return (
    <div class={styles.text}>
      <span class={styles.name}>{look.name}</span>
      {look.use && <span class={styles.use}>{look.use}</span>}
      <span class={styles.state}>
        <StatePill secret={secret} />
        {expiry && <Expiry expiry={expiry} onRenew={onRenew} />}
        {isOut(secret) && <span class={styles.without}>{look.without}</span>}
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
      <About {...props} />
      {!isWaiting && (
        <div class={styles.actions}>
          <Actions {...props} />
        </div>
      )}
    </div>
  );
};
