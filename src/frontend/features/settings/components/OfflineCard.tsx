// CU-25 RF-SC-02: «Seguir vendiendo sin internet», for this person's computers; the phone only says that it is not there yet.
import type { JSX } from "preact";
import { isCutHere } from "@domain/Offline/isCutHere";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { offlineSwitch } from "@domain/Offline/offlineSwitch";
import { serverContact } from "@domain/Offline/serverContact";
import { shopTime } from "@shared/shopHours/shopTime";
import { Card, Help, Setting, Switch, useViewport } from "@modules/ui-kit/client/ui/index";
import { chooseOffline } from "../chooseOffline";
import { offlineDetail } from "../offlineDetail";
import styles from "./LookCard.module.css";

const name = "Seguir vendiendo sin internet";

const help = (
  <Help title="Sin internet" width={320}>
    Si se corta internet, seguís vendiendo en esta compu. Las ventas quedan guardadas acá, cifradas, y se
    mandan solas cuando vuelve.
  </Help>
);

const OnPhone = (): JSX.Element => (
  <Card title="Sin internet">
    <div class={styles.box}>
      <Setting name={name} icon="wifi-off" detail="Por ahora, solo en la compu." />
    </div>
  </Card>
);

const detailNow = (): string => {
  const [heard, now] = [serverContact.heardAt() ?? new Date(), new Date(serverContact.now().time)];
  const facts = { isOn: offlineSwitch.isOn(), isReady: offlineDevice.isReady.value, isCut: isCutHere() };
  return offlineDetail({ ...facts, heard, isToday: shopTime.dayOf(heard) === shopTime.dayOf(now) });
};

const OnComputer = (): JSX.Element => (
  <Card title="Sin internet" help={help}>
    <div class={styles.box}>
      <Setting
        name={name}
        icon="wifi-off"
        detail={detailNow()}
        control={<Switch isOn={offlineSwitch.isOn()} label={name} onChange={chooseOffline} />}
      />
    </div>
  </Card>
);

export const OfflineCard = (): JSX.Element => (useViewport().isPhone.value ? <OnPhone /> : <OnComputer />);
