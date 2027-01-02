// CU-20 RF-CF-12: the last copy (when, how much and whether it went well; if not, why in plain words), the last
// restore test (also how long it took) and the next of each.
import type { ComponentChildren, JSX } from "preact";
import { MiniStat, Pill, type IconName } from "@modules/ui-kit/client/ui/index";
import type { BackupRunShown } from "@shared/backup/types";
import { sizeText } from "@shared/backup/sizeText";
import { durationText } from "../backupTexts";
import { useBackup } from "../useBackup";
import styles from "./CopyStats.module.css";

// While a copy runs: the words and a bar that keeps going (the app is still usable).
const Running = (): JSX.Element => (
  <span class={styles.running}>
    <b class={styles.value}>Haciendo la copia…</b>
    <span class={styles.track} aria-hidden="true">
      <span class={styles.bar} />
    </span>
  </span>
);

type Ended = Exclude<BackupRunShown["status"], "running">;

const pills: Record<Ended, { text: string; tone: "success" | "error" | "neutral"; icon: IconName }> = {
  done: { text: "Salió bien", tone: "success", icon: "circle-check" },
  unchanged: { text: "Sin cambios", tone: "neutral", icon: "equal-not" },
  failed: { text: "Falló", tone: "error", icon: "circle-x" },
};

// Why it failed; or what a test that went well did not look at.
const Said = ({ run }: { run: BackupRunShown }): JSX.Element | null => {
  if (run.status === "failed") return <span class={styles.why}>{run.text}</span>;
  return run.operation === "test" && run.text ? <span class={styles.extra}>{run.text}</span> : null;
};

const Result = ({ run, extra }: { run: BackupRunShown; extra: string | null }): JSX.Element => {
  const pill = pills[run.status as Ended];
  return (
    <span class={styles.result}>
      <b class={styles.value}>{run.when}</b>
      <span class={styles.facts}>
        <Pill size="sm" tone={pill.tone} icon={pill.icon}>
          {pill.text}
        </Pill>
        {extra && <span class={styles.extra}>{extra}</span>}
      </span>
      <Said run={run} />
    </span>
  );
};

const RunStat = ({ label, children }: { label: string; children: ComponentChildren }): JSX.Element => (
  <MiniStat label={label} isRound class={styles.stat}>
    {children}
  </MiniStat>
);

const Nothing = ({ text }: { text: string }): JSX.Element => <span class={styles.nothing}>{text}</span>;

const LastCopy = ({ copy }: { copy: BackupRunShown | null }): JSX.Element => {
  if (!copy) return <Nothing text="Todavía no hay" />;
  if (copy.status === "running") return <Running />;
  return <Result run={copy} extra={copy.sizeBytes === null ? null : sizeText(copy.sizeBytes)} />;
};

export const LastCopyStat = (): JSX.Element => (
  <RunStat label="Última copia">
    <LastCopy copy={useBackup().data.value.lastCopy} />
  </RunStat>
);

export const LastTestStat = (): JSX.Element => {
  const test = useBackup().data.value.lastTest;
  const took = test?.durationMs ? `Tardó ${durationText(test.durationMs)}` : null;
  return (
    <RunStat label="Última prueba">
      {test ? <Result run={test} extra={took} /> : <Nothing text="Todavía no hay" />}
    </RunStat>
  );
};

const Next = ({ label, when }: { label: string; when: string | null }): JSX.Element => (
  <RunStat label={label}>
    {when ? <b class={styles.value}>{when}</b> : <Nothing text="Sin conectar, no hay" />}
  </RunStat>
);

export const NextCopyStat = (): JSX.Element => (
  <Next label="Próxima copia" when={useBackup().data.value.nextCopy} />
);

export const NextTestStat = (): JSX.Element => (
  <Next label="Próxima prueba" when={useBackup().data.value.nextTest} />
);
