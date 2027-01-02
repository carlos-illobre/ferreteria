// RF-CF-34 ADR-0048 §18: full copies, the recommended, or incremental ones in between: how often each, what it would take and what
// it asks for; with the incremental ones, every how many days a full one.
import type { JSX } from "preact";
import { Pill } from "@modules/ui-kit/client/ui/index";
import { countText } from "@modules/es-ar/shared/countText";
import type { SpaceEstimate } from "@shared/backup/estimateSpace";
import { sizeText } from "@shared/backup/sizeText";
import type { BackupSettingId } from "@shared/backup/backupSettings";
import type { BackupSettingShown } from "@shared/backup/types";
import { savingText } from "../savingText";
import { useBackup } from "../useBackup";
import { BackupSettingField } from "./BackupSettingField";
import styles from "./CopyMode.module.css";

const useSetting = (id: BackupSettingId): BackupSettingShown =>
  useBackup().data.value.settings.find((one) => one.id === id) as BackupSettingShown;

interface ModeProps {
  value: "0" | "1";
  name: string;
  why: string;
  often: string;
  estimate: SpaceEstimate | undefined;
}

const Mode = ({ value, name, why, often, estimate }: ModeProps): JSX.Element => {
  const store = useBackup();
  const setting = useSetting("backupIncremental");
  return (
    <button
      type="button"
      role="radio"
      aria-checked={store.typed.value.backupIncremental === value}
      class={styles.mode}
      onClick={() => store.type(setting, value)}
    >
      <span class={styles.name}>
        {name}
        {setting.initial === Number(value) && (
          <Pill tone="brand" size="sm">
            Recomendada
          </Pill>
        )}
      </span>
      <span class={styles.often}>{often}</span>
      <span class={styles.why}>{why}</span>
      {estimate && (
        <span class={styles.takes}>
          <b>{sizeText(estimate.today)}</b> hoy · <b>{sizeText(estimate.inAYear)}</b> en un año
        </span>
      )}
    </button>
  );
};

export const CopyMode = (): JSX.Element => {
  const { typed, byMode } = useBackup();
  const days = useSetting("backupFullEveryDays");
  const every = `Una cada ${countText(Number(typed.value.backupEveryHours), "hora")}`;
  const fullEvery = `una completa cada ${countText(Number(typed.value.backupFullEveryDays), "día")}`;
  return (
    <div class={styles.body}>
      <span class={styles.title}>Cómo se copia la base</span>
      <div class={styles.modes} role="radiogroup" aria-label="Cómo se copia la base">
        <Mode
          value="0"
          name="Completa"
          often={every}
          why="Cada copia trae todo y alcanza sola para recuperar."
          estimate={byMode.value?.full}
        />
        <Mode
          value="1"
          name="Incremental"
          often={`${every}, y ${fullEvery}`}
          why="Trae solo lo que cambió: para recuperarla hace falta también su completa. Si esa falta, no sirve."
          estimate={byMode.value?.incremental}
        />
      </div>
      {byMode.value && <p class={styles.saving}>{savingText(byMode.value)}</p>}
      {typed.value.backupIncremental === "1" && <BackupSettingField setting={days} />}
    </div>
  );
};
