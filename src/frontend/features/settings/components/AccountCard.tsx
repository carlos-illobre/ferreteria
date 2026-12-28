// CU-02
// RF-US-02: the fingerprint is registered on the phone only. The phone shows the same card. Its foot says the version
// this page was built as (RF-GE-12): a phone has no tab to show it.
import type { JSX } from "preact";
import { versionLabel } from "@shared/app-version";
import type { Settings } from "@shared/settings/types";
import { Avatar, Button, Card, CardBody, Pill, Setting, showToast } from "@modules/ui-kit/client/ui/index";
import { useLocation } from "preact-iso";
import { deleteSession } from "../api";
import styles from "./AccountCard.module.css";
import text from "@modules/ui-kit/client/theme/text.module.css";

export interface AccountCardProps {
  settings: Settings;
}

const useLogout = (): (() => void) => {
  const { route } = useLocation();
  return () => {
    void deleteSession().catch(() => undefined);
    showToast({ text: "Saliste de Ferrebress", icon: "log-out" });
    setTimeout(() => route(import.meta.env.BASE_URL), 900);
  };
};

const Foot = (): JSX.Element => (
  <>
    <span class={`${text.quieter} ${text.grow}`}>
      Ferrebress · {versionLabel(import.meta.env.VITE_BUILD_NUMBER)}
    </span>
    <Button variant="plain" size="sm" icon="log-out" data-shortcut="app.signOut" onClick={useLogout()}>
      Salir
    </Button>
  </>
);

export const AccountCard = ({ settings: { account, fingerprint } }: AccountCardProps): JSX.Element => (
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
