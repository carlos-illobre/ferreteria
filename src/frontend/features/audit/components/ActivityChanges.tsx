// P-21 RF-AU-05 RF-AU-19: what the person changed by hand, field by field (before → after; what was added or taken
// away; a secret or personal field only that it changed), and what the action made the system change.
import type { JSX } from "preact";
import { Icon } from "@modules/ui-kit/client/ui/index";
import { shortcutName } from "@domain/Shortcuts/shortcutName";
import type { ActivityEntry, ActivityField } from "@shared/audit/types";
import styles from "./ActivityDetail.module.css";

const Value = ({ field }: { field: ActivityField }): JSX.Element => {
  if (field.isHidden) return <span class={styles.hidden}>Se cambió; no se muestra</span>;
  if (field.before === undefined) return <span>{`Se agregó ${field.after ?? ""}`}</span>;
  if (field.after === undefined)
    return (
      <span>
        {"Se sacó "}
        <s class={styles.before}>{field.before}</s>
      </span>
    );
  return (
    <span>
      <span class={styles.before}>{field.before}</span>
      {/* An icon, not the «→» character: the app's fonts lack it, and its fallback font loads late. */}
      <span class={styles.arrow} role="img" aria-label="pasó a">
        <Icon name="arrow-right" size="s" />
      </span>
      <b>{field.after}</b>
    </span>
  );
};

export const ActivityChanges = ({ entry }: { entry: ActivityEntry }): JSX.Element => (
  <span class={styles.lines}>
    {entry.changes.map(({ record, shortcut, fields }) => (
      <span key={shortcut ?? record} class={styles.change}>
        <small>{shortcut === undefined ? record : shortcutName(shortcut)}</small>
        {fields.map((field) => (
          <span key={field.name} class={styles.field}>
            <span class={styles.fieldName}>{`${field.name}:`}</span> <Value field={field} />
          </span>
        ))}
      </span>
    ))}
    {entry.summary.length > 0 && (
      <span class={styles.change}>
        <small>Lo que cambió el sistema</small>
        <ul class={styles.summary}>
          {entry.summary.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </span>
    )}
  </span>
);
