// CU-20 RF-CF-20 ADR-0048 §11.9: the last operations of the copies (copies, restore tests, alerts and restores from
// the terminal), newest first, each with its result. Who did what is in the activity record (CU-21), not here.
import type { JSX } from "preact";
import { List, ListItem, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { BackupRunShown } from "@shared/backup/types";
import { sizeText } from "@shared/backup/sizeText";
import { runTitle } from "../backupTexts";
import { useBackup } from "../useBackup";
import styles from "./RunList.module.css";

const icons: Record<BackupRunShown["operation"], IconName> = {
  copy: "upload",
  test: "list-checks",
  restore: "history",
  alert: "triangle-alert",
};

type Tone = "success" | "error" | "urgent" | "neutral";

const results: Record<BackupRunShown["status"], { text: string; tone: Tone }> = {
  done: { text: "Bien", tone: "success" },
  unchanged: { text: "Sin cambios", tone: "neutral" },
  failed: { text: "Falló", tone: "error" },
  running: { text: "En curso", tone: "neutral" },
};

// An alert is not a result; a restore from the terminal was made, not checked.
const resultOf = (run: BackupRunShown): { text: string; tone: Tone } => {
  if (run.operation === "alert") return { text: "Alerta", tone: "urgent" };
  return run.operation === "restore" && run.status === "done"
    ? { text: "Hecha", tone: "success" }
    : results[run.status];
};

const tileTone = (tone: Tone): "success" | "danger" | "urgent" | "muted" =>
  (({ success: "success", error: "danger", urgent: "urgent", neutral: "muted" }) as const)[tone];

const Run = ({ run }: { run: BackupRunShown }): JSX.Element => {
  const result = resultOf(run);
  const facts = [run.when, run.sizeBytes === null ? null : sizeText(run.sizeBytes)]
    .filter(Boolean)
    .join(" · ");
  return (
    <ListItem
      lead={<Tile icon={icons[run.operation]} tone={tileTone(result.tone)} />}
      end={
        <Pill size="sm" tone={result.tone}>
          {result.text}
        </Pill>
      }
    >
      <b class={styles.title}>{runTitle(run)}</b>
      <span class={styles.facts}>{facts}</span>
      {run.text && <span class={result.tone === "error" ? styles.why : styles.note}>{run.text}</span>}
    </ListItem>
  );
};

export const RunList = (): JSX.Element => {
  const { runs } = useBackup().data.value;
  if (!runs.length) return <p class={styles.none}>Todavía no hay operaciones.</p>;
  return (
    <List class={styles.list}>
      {runs.map((run) => (
        <Run key={run.id} run={run} />
      ))}
    </List>
  );
};
