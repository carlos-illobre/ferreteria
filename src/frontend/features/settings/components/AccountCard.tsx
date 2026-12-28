// CU-02
// RF-US-02: the fingerprint is registered on the phone only. The phone shows the same card. Its foot says the version
// this page was built as (RF-GE-12): a phone has no tab to show it.
import type { JSX } from "preact";
import { versionLabel } from "@shared/app-version";
import type { Settings } from "@shared/settings/types";
import { Avatar, Button, Card, CardBody, Pill, Setting } from "@modules/ui-kit/client/ui/index";
import styles from "./AccountCard.module.css";
import text from "@modules/ui-kit/client/theme/text.module.css";

export interface AccountCardProps {
  settings: Settings;
  // «Salir», the app's own (app/useLeave.ts).
  onLeave: () => void;
}

const Foot = ({ onLeave }: Pick<AccountCardProps, "onLeave">): JSX.Element => (
  <>
    <span class={`${text.quieter} ${text.grow}`}>
      Ferrebress · {versionLabel(import.meta.env.VITE_BUILD_NUMBER)}
    </span>
    <Button variant="plain" size="sm" icon="log-out" data-shortcut="app.signOut" onClick={onLeave}>
      Salir
    </Button>
  </>
);

export const AccountCard = ({
  settings: { account, fingerprint },
  onLeave,
}: AccountCardProps): JSX.Element => (
  <Card title="Tu cuenta" foot={<Foot onLeave={onLeave} />}>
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
