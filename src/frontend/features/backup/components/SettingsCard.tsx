// RF-CF-32 RF-CF-34 RF-CF-04 RF-CF-09 ADR-0048 §8 §17: what is chosen and what it costs: on the left (on top, on the phone) how much may be
// lost, how soon it has to work again and what goes in the copies; on the right what that would take in Google Drive, as
// it is typed. The settings used now and then, folded; the foot saves all of them, confirming who acts first.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Card, Disclosure, Switch } from "@modules/ui-kit/client/ui/index";
import { backupFileKinds, fileKindSettings, type BackupFileKind } from "@shared/backup/backupFileKinds";
import { sizeText } from "@shared/backup/sizeText";
import type { BackupSettingShown } from "@shared/backup/types";
import { fileKindLooks, mainSettings } from "../backupSettingLooks";
import { durationText } from "../backupTexts";
import { useBackup } from "../useBackup";
import { BackupSettingField } from "./BackupSettingField";
import { CopyMode } from "./CopyMode";
import { MoreSettings, SettingsFoot } from "./BackupSettings";
import { SpaceNeeded } from "./SpaceNeeded";
import styles from "./SettingsCard.module.css";

const useSetting = (id: string): BackupSettingShown =>
  useBackup().data.value.settings.find((one) => one.id === id) as BackupSettingShown;

const Main = ({ id }: { id: string }): JSX.Element => <BackupSettingField setting={useSetting(id)} />;

// Beside how soon: what the last test took, and what it does not measure (RF-CF-14: restoring is by hand).
const LastTest = (): JSX.Element | null => {
  const took = useBackup().data.value.lastTest?.durationMs;
  if (!took) return null;
  return (
    <p class={styles.note}>
      {`La última prueba tardó ${durationText(took)}. Mide bajar y comprobar las copias, no toda la restauración a mano.`}
    </p>
  );
};

const Kind = ({ kind }: { kind: BackupFileKind }): JSX.Element => {
  const store = useBackup();
  const setting = useSetting(fileKindSettings[kind]);
  const { name, one, why } = fileKindLooks[kind];
  const facts = store.data.value.space?.files[kind] ?? { count: 0, bytes: 0 };
  const isChanged = store.changed.value.includes(setting);
  return (
    <div class={`${styles.kind} ${isChanged ? styles.isChanged : ""}`}>
      <span class={styles.text}>
        <b>{name}</b>
        <span class={styles.why}>{why}</span>
      </span>
      <span class={styles.size}>
        <b>{sizeText(facts.bytes)}</b>
        <span class={styles.why}>{countText(facts.count, one)}</span>
      </span>
      <Switch
        isOn={store.typed.value[setting.id] === "1"}
        label={name}
        onChange={(isOn) => store.type(setting, isOn ? "1" : "0")}
      />
    </div>
  );
};

const Base = (): JSX.Element => (
  <div class={styles.kind}>
    <span class={styles.text}>
      <b>La base de datos</b>
      <span class={styles.why}>Ventas, caja, stock, precios, clientes y todo lo demás</span>
    </span>
    <span class={styles.always}>Siempre</span>
  </div>
);

export const SettingsCard = (): JSX.Element => (
  <Card title="Qué se copia y cuánto ocupa" isPop delay={120}>
    <div class={styles.body}>
      <div class={styles.chosen}>
        <div class={styles.main}>
          {mainSettings.map((id) => (
            <Main key={id} id={id} />
          ))}
        </div>
        <LastTest />
        <CopyMode />
        <div class={styles.kinds}>
          <Base />
          {backupFileKinds.map((kind) => (
            <Kind key={kind} kind={kind} />
          ))}
        </div>
      </div>
      <SpaceNeeded />
    </div>
    <div class={styles.more}>
      <Disclosure summary="Más ajustes: horarios, cuántas se guardan, prueba y avisos">
        <MoreSettings />
      </Disclosure>
    </div>
    <div class={styles.foot}>
      <SettingsFoot />
    </div>
  </Card>
);
