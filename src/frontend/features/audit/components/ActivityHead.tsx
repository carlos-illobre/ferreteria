// P-21 RF-AU-19 RF-AU-10: the head of an entry: its type's icon and tone, what was done, when and in which group;
// what was not done says so from its outcome, whatever its code (S4 UI-2), and why when the server has the words.
import type { JSX } from "preact";
import { Notice, Tile } from "@modules/ui-kit/client/ui/index";
import { activityLook } from "../activityLook";
import type { ActivityEntry } from "@shared/audit/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ActivityDetail.module.css";

export const ActivityHead = ({ entry }: { entry: ActivityEntry }): JSX.Element => {
  const look = activityLook(entry);
  return (
    <>
      <div class={styles.head}>
        <Tile icon={look.icon} tone={look.tile} size="lg" iconSize="l" />
        <div>
          <h2 class={`${text.section} ${styles.title}`}>{look.text}</h2>
          <div class={text.quiet}>{`${entry.day}, ${entry.when} · ${look.group}`}</div>
        </div>
      </div>
      {entry.outcome === "rejected" && (
        <Notice tone="urgent" icon="circle-alert" isInline>
          <b>No se hizo.</b> {entry.refusal}
        </Notice>
      )}
    </>
  );
};
