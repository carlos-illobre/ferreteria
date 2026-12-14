import type { JSX } from "preact";
import type { Settings } from "@shared/settings/types";
import { Avatar, Button, Card, CardBody, Icon, Pill, Setting, showToast, useViewport } from "@lib/ui/index";
import { useLocation } from "preact-iso";
import styles from "./AccountCard.module.css";
import text from "./settingsText.module.css";

export interface AccountCardProps {
  settings: Settings;
}

const useLogout = (): (() => void) => {
  const { route } = useLocation();
  return () => {
    showToast({ text: "Saliste de Ferrebress", icon: "log-out" });
    setTimeout(() => route(`${import.meta.env.BASE_URL}login`), 900);
  };
};

const Foot = (): JSX.Element => (
  <>
    <span class={`${text.quieter} ${text.grow}`}>Ferrebress · versión de prueba</span>
    <Button variant="plain" size="sm" onClick={useLogout()}>
      <Icon name="log-out" size="s" />
      Salir
    </Button>
  </>
);

const Desktop = ({ settings: { account, fingerprint } }: AccountCardProps): JSX.Element => (
  <Card title="Tu cuenta" foot={<Foot />}>
    <CardBody>
      <div class={styles.person}>
        <Avatar initials={account.initials} size="lg" />
        <div class={text.grow}>
          <div class={text.row}>{account.name}</div>
          <div class={text.quiet}>{account.email}</div>
        </div>
      </div>
      {fingerprint && (
        <Setting
          name="Huella"
          icon="fingerprint"
          detail={`Registrada en el celular el ${fingerprint.registeredOn}`}
          control={
            <Pill tone="success" icon="circle-check">
              Activa
            </Pill>
          }
          class={styles.fingerprint}
        />
      )}
    </CardBody>
  </Card>
);

// On the phone the account is two short rows: the fingerprint and the email with «Salir».
const Phone = ({ settings: { account, fingerprint } }: AccountCardProps): JSX.Element => (
  <Card>
    {fingerprint && <Setting name="Huella" control={<Pill tone="success">Activa</Pill>} class={styles.row} />}
    <Setting
      name={account.email}
      control={
        <Button variant="plain" size="sm" onClick={useLogout()}>
          Salir
        </Button>
      }
      class={styles.row}
    />
  </Card>
);

// RF-US-02: the fingerprint is registered on the phone only.
export const AccountCard = ({ settings }: AccountCardProps): JSX.Element =>
  useViewport().isPhone.value ? <Phone settings={settings} /> : <Desktop settings={settings} />;
