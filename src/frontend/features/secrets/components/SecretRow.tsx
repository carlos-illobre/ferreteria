// RF-CF-16 ADR-0049 §3.1 §3.6: one secret, never its value: loaded on a day, only in the server's configuration, or
// missing; with what can be done to it. RF-LP-02 (S3 SRV-2): the GitHub key shows the requests' project it works on,
// and asks for it first; and so the AI key its model (ADR-0034 §1).
import type { ComponentChildren, JSX } from "preact";
import { Button, LinkButton, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { secretLooks } from "../secretLooks";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { shopTime } from "@shared/shopHours/shopTime";
import type { SecretExpiry, SecretShown } from "@shared/secrets/types";
import styles from "./SecretRow.module.css";

export interface SecretRowProps {
  secret: SecretShown;
  // What the key is tested with, shown as it is: the GitHub project of the requests (RF-LP-02), the AI model (ADR-0034 §1).
  beside: ComponentChildren;
  // Without it, the key cannot be loaded yet.
  isWaiting: boolean;
  // What it is for is off because nobody chose it (the AI), not because its key is missing.
  isOff?: boolean;
  onLoad: () => void;
  onDelete: () => void;
  // RF-CF-27: how to renew it.
  onRenew: () => void;
}

const dayText = (instant: string): string => dayMonthYear(shopTime.dayOf(new Date(instant)));

const MissingPill = ({ isOff }: { isOff: boolean }): JSX.Element =>
  isOff ? (
    <Pill size="sm">Apagada</Pill>
  ) : (
    <Pill size="sm" tone="urgent" icon="circle-alert">
      Sin cargar
    </Pill>
  );

const StatePill = ({ secret, isOff }: { secret: SecretShown; isOff: boolean }): JSX.Element | null => {
  // RF-CF-27: past its day it no longer works, whenever it was loaded.
  if (secret.expiry?.stage === "past") return null;
  if (secret.state === "loaded")
    return (
      <Pill size="sm" tone="success" icon="circle-check">
        {`Cargada el ${dayText(secret.loadedAt)}`}
      </Pill>
    );
  if (secret.state === "server")
    return (
      <Pill size="sm" tone="neutral" icon="lock">
        Está en la configuración del servidor
      </Pill>
    );
  return <MissingPill isOff={isOff} />;
};

// RF-CF-27: the day it expires; near it, or past it, how to renew it.
const Expiry = ({ expiry, onRenew }: { expiry: SecretExpiry; onRenew: () => void }): JSX.Element => {
  const day = dayText(expiry.at);
  if (expiry.stage === "far") return <Pill size="sm">{`Vence el ${day}`}</Pill>;
  const isPast = expiry.stage === "past";
  return (
    <>
      <Pill size="sm" tone={isPast ? "error" : "urgent"} icon="circle-alert">
        {isPast ? `Vencida el ${day}` : `Vence el ${day}`}
      </Pill>
      <LinkButton onClick={onRenew}>Cómo renovarla</LinkButton>
    </>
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

// Without it, or past its day, what it is for does not work.
const isOut = ({ state, expiry }: SecretShown): boolean => state === "missing" || expiry?.stage === "past";

// Its name, what it is for and its state; without it, or past its day, what stops working.
const About = ({
  secret,
  beside,
  isOff,
  onRenew,
}: Pick<SecretRowProps, "secret" | "beside" | "isOff" | "onRenew">): JSX.Element => {
  const look = secretLooks[secret.id];
  const { expiry } = secret;
  return (
    <div class={styles.text}>
      <span class={styles.name}>{look.name}</span>
      <span class={styles.use}>{look.use}</span>
      <span class={styles.state}>
        <StatePill secret={secret} isOff={Boolean(isOff)} />
        {expiry && <Expiry expiry={expiry} onRenew={onRenew} />}
        {isOut(secret) && <span class={styles.without}>{look.without}</span>}
      </span>
      {beside}
    </div>
  );
};

export const SecretRow = (props: SecretRowProps): JSX.Element => {
  const { secret } = props;
  const isWaiting = props.isWaiting && secret.state === "missing";
  return (
    <div class={styles.row}>
      <Tile icon={secretLooks[secret.id].icon} tone={secret.state === "missing" ? "muted" : "brand"} />
      <About secret={secret} beside={props.beside} isOff={Boolean(props.isOff)} onRenew={props.onRenew} />
      {!isWaiting && (
        <div class={styles.actions}>
          <Actions {...props} />
        </div>
      )}
    </div>
  );
};
