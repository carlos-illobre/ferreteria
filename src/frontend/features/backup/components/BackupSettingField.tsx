// RF-CF-04 ADR-0048 §8: one setting of the copies in its tile, as a parameter of Administración: its name, why, the
// field with its unit and, under it, its range («Entre 1 y 8», from securityLimits.ts) and its initial value. A
// switch is yes or no. What changed stands out and offers going back to the initial value.
import type { JSX } from "preact";
import { Button, ErrorText, Input, Switch } from "@modules/ui-kit/client/ui/index";
import { backupSettingNames, type NamedBackupSettingId } from "@shared/backup/backupSettingNames";
import type { BackupSettingShown } from "@shared/backup/types";
import { backupSettingWhy, backupUnitTexts, settingInitials } from "../backupSettingLooks";
import { typedValue } from "../createBackup";
import { useBackup } from "../useBackup";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./BackupSettingField.module.css";

interface SettingProps {
  setting: BackupSettingShown;
}

const nameOf = (setting: BackupSettingShown): string =>
  backupSettingNames[setting.id as NamedBackupSettingId];

const unitOf = (setting: BackupSettingShown): string =>
  setting.unit === "switch" ? "" : backupUnitTexts[setting.unit];

// «2 horas», «10 %».
const withUnit = (setting: BackupSettingShown, value: number): string =>
  setting.unit === "percent" ? `${value} %` : `${value} ${unitOf(setting)}`;

// Under the field: the range and the initial value, or, once changed, the way back to it.
const Foot = ({ setting }: SettingProps): JSX.Element => {
  const store = useBackup();
  const isBack =
    store.changed.value.includes(setting) && store.typed.value[setting.id] !== String(setting.initial);
  if (!isBack)
    return (
      <span class={styles.range}>{`Entre ${setting.min} y ${setting.max} · Inicial ${setting.initial}`}</span>
    );
  return (
    <Button
      variant="plain"
      size="sm"
      icon="rotate-ccw"
      class={styles.back}
      onClick={() => store.backToInitial(setting)}
    >
      {`Volver a ${withUnit(setting, setting.initial)}`}
    </Button>
  );
};

const NumberField = ({ setting }: SettingProps): JSX.Element => {
  const store = useBackup();
  const text = store.typed.value[setting.id] ?? "";
  const isValid = typedValue(setting, text) !== null;
  return (
    <div class={styles.foot}>
      <Input
        value={text}
        label={nameOf(setting)}
        maxLength={textLimits.number}
        isNumeric
        inputMode="numeric"
        isInvalid={!isValid}
        groupClass={styles.group}
        suffix={unitOf(setting)}
        onInput={(value) => store.type(setting, value)}
      />
      <Foot setting={setting} />
      {!isValid && <ErrorText>{`Tiene que estar entre ${setting.min} y ${setting.max}`}</ErrorText>}
    </div>
  );
};

const SwitchField = ({ setting }: SettingProps): JSX.Element => {
  const store = useBackup();
  const isOn = store.typed.value[setting.id] === "1";
  return (
    <div class={`${styles.foot} ${styles.switch}`}>
      <span class={styles.answer}>{isOn ? "Sí" : "No"}</span>
      <Switch isOn={isOn} label={nameOf(setting)} onChange={(on) => store.type(setting, on ? "1" : "0")} />
    </div>
  );
};

export const BackupSettingField = ({ setting }: SettingProps): JSX.Element => {
  const isChanged = useBackup().changed.value.includes(setting);
  const initials = settingInitials[setting.id as NamedBackupSettingId];
  const why = backupSettingWhy[setting.id as NamedBackupSettingId];
  return (
    <div class={`${styles.cell} ${isChanged ? styles.isChanged : ""}`}>
      <span class={styles.name}>
        {nameOf(setting)}
        {initials && <span class={styles.initials}>{initials}</span>}
      </span>
      {why && <span class={styles.why}>{why}</span>}
      {setting.unit === "switch" ? <SwitchField setting={setting} /> : <NumberField setting={setting} />}
    </div>
  );
};
