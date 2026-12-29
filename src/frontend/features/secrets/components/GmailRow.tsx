// CU-28 RF-CR-04 RF-CR-08 RF-CR-12 RF-CR-13: the business Gmail: which mailbox and since when, how its last test ended, and what can be done with it; without it, what is done instead.
import type { JSX } from "preact";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { Button, LinkButton, Notice, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { mailConnectTexts } from "@shared/mail/mailConnectTexts";
import type { MailData } from "@shared/mail/types";
import { shopTime } from "@shared/shopHours/shopTime";
import { useGmail } from "../useGmail";
import styles from "./SecretRow.module.css";

const State = ({ mailbox, connection }: MailData): JSX.Element =>
  mailbox ? (
    <Pill size="sm" tone="success" icon="circle-check">
      {`${mailbox.address}, desde el ${dayMonthYear(shopTime.dayOf(new Date(mailbox.since)))}`}
    </Pill>
  ) : (
    <>
      <Pill size="sm" tone={connection === "closed" ? "neutral" : "urgent"} icon="circle-alert">
        Sin conectar
      </Pill>
      <span class={styles.without}>
        {connection === "closed"
          ? "Esta instalación no manda correos."
          : "Los recibos se imprimen o se descargan."}
      </span>
    </>
  );

// ADR-0062 §2: the keys of its own Google project go first; connected, they do not change.
const ClientLine = (): JSX.Element | null => {
  const store = useGmail();
  const { connection } = store.data.value;
  const ask = (): void => void store.askClient();
  if (connection === "noClient")
    return (
      <p class={styles.first}>
        Primero hay que cargar las claves de su proyecto de Google.{" "}
        <LinkButton onClick={ask}>Cargar las claves</LinkButton>
      </p>
    );
  if (connection !== "disconnected") return null;
  return (
    <span class={styles.project}>
      Claves de Google cargadas. <LinkButton onClick={ask}>Cambiar</LinkButton>
    </span>
  );
};

const LastTest = (): JSX.Element | null => {
  const store = useGmail();
  const { lastTest } = store.data.value;
  if (!lastTest) return null;
  return (
    <span class={styles.project} role="status">
      {lastTest.preview ? null : "Última prueba: "}
      <b class={styles.repo}>{lastTest.text}</b>{" "}
      {lastTest.preview && (
        <LinkButton onClick={() => (store.open.value = "preview")}>Ver cómo salía</LinkButton>
      )}
    </span>
  );
};

const Back = (): JSX.Element | null => {
  const { back, data } = useGmail();
  const isDone = back === "connected";
  // Disconnected meanwhile, it is no longer so.
  if (!back || isDone !== (data.value.connection === "connected")) return null;
  return (
    <Notice tone={isDone ? "success" : "urgent"} icon={isDone ? "circle-check" : "circle-alert"} isInline>
      {mailConnectTexts[back]}
    </Notice>
  );
};

const Actions = (): JSX.Element => {
  const store = useGmail();
  const { connection } = store.data.value;
  const isBusy = store.isBusy.value;
  if (connection === "disconnected")
    return (
      <Button variant="soft" icon="mail" isBusy={isBusy} onClick={() => void store.connect()}>
        Conectar
      </Button>
    );
  return (
    <>
      <Button variant="soft" icon="send" isBusy={isBusy} onClick={() => void store.test()}>
        Probar
      </Button>
      <Button
        variant="danger"
        icon="cloud-off"
        isDisabled={isBusy}
        onClick={() => (store.open.value = "disconnect")}
      >
        Desconectar
      </Button>
    </>
  );
};

export const GmailRow = (): JSX.Element => {
  const data = useGmail().data.value;
  return (
    <div class={styles.row}>
      <Tile icon="mail" tone={data.mailbox ? "brand" : "muted"} />
      <div class={styles.text}>
        <span class={styles.name}>Gmail del negocio</span>
        <span class={styles.use}>
          Manda los recibos de sueldo. La aplicación solo puede enviar: no lee la casilla.
        </span>
        <span class={styles.state}>
          <State {...data} />
        </span>
        <ClientLine />
        <LastTest />
        <Back />
      </div>
      {(data.connection === "disconnected" || data.connection === "connected") && (
        <div class={styles.actions}>
          <Actions />
        </div>
      )}
    </div>
  );
};
