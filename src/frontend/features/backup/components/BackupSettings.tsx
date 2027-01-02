// RF-CF-04 ADR-0048 §8 RF-US-29: the settings of the copies used now and then, by what they are about; the foot
// discards or saves all of them, confirming who acts first.
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { DiscardButton } from "@domain/DiscardButton/DiscardButton";
import { countText } from "@modules/es-ar/shared/countText";
import { backupSettingGroups } from "../backupSettingLooks";
import { useBackup } from "../useBackup";
import { BackupSettingField } from "./BackupSettingField";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./BackupSettings.module.css";

export const MoreSettings = (): JSX.Element => {
  const { settings } = useBackup().data.value;
  return (
    <div class={styles.groups}>
      {backupSettingGroups.map((group) => (
        <div key={group.name} class={styles.group}>
          <span class={styles.name}>{group.name}</span>
          <div class={styles.cells}>
            {group.ids.map((id) => {
              const setting = settings.find((one) => one.id === id);
              return setting && <BackupSettingField key={id} setting={setting} />;
            })}
          </div>
        </div>
      ))}
    </div>
  );
};

// RF-GE-14: why they cannot be saved yet.
const settingsStop = (changes: number, wrong: number): string | null => {
  if (wrong > 0) return "Revisá los números marcados.";
  return changes > 0 ? null : "No hay cambios para guardar.";
};

// How many changes wait, and the two ways out.
export const SettingsFoot = (): JSX.Element => {
  const store = useBackup();
  const count = store.changed.value.length;
  const stop = settingsStop(count, store.invalid.value.length);
  return (
    <div class={styles.foot}>
      <span class={`${text.quiet} ${styles.count}`}>
        {count ? countText(count, "cambio sin guardar", { many: "cambios sin guardar" }) : "Sin cambios"}
      </span>
      <DiscardButton
        variant="plain"
        offWhy={count ? null : "No hay cambios para descartar."}
        data-shortcut="backups.discard"
        hasChanges={count > 0}
        onDiscard={store.discard}
      >
        Descartar
      </DiscardButton>
      <Button
        variant="primary"
        offWhy={stop}
        isBusy={store.isSaving.value}
        data-shortcut="backups.save"
        onClick={() => void store.save()}
      >
        Guardar cambios
      </Button>
    </div>
  );
};
