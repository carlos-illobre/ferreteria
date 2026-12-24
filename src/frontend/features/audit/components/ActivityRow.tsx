// P-21 RF-AU-19: one entry of the list: the icon and tone of its type, what was done, by whom and to whom (what the
// phrase does not already say), when, and «No se hizo» when it was not done.
import type { JSX } from "preact";
import { withoutDirectionMarks } from "@modules/es-ar/shared/withoutDirectionMarks";
import { ForeignText, ListItem, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { activityLook } from "../activityLook";
import { targetLabel } from "../activityTargets";
import type { ActivityItem } from "@shared/audit/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ActivityList.module.css";

export interface ActivityRowProps {
  item: ActivityItem;
  isOpen: boolean;
  onOpen: () => void;
}

// Who did it and whom it touched, what the phrase does not already say; each name isolated (S4 UI-3).
const detailOf = (item: ActivityItem, phrase: string): JSX.Element[] =>
  [
    item.who.name,
    ...item.shown.map(targetLabel).filter((label) => !phrase.includes(withoutDirectionMarks(label))),
  ].map((name, index) => (
    <span key={index}>
      {index > 0 && " · "}
      <ForeignText>{name}</ForeignText>
    </span>
  ));

export const ActivityRow = ({ item, isOpen, onOpen }: ActivityRowProps): JSX.Element => {
  const look = activityLook(item);
  return (
    <ListItem
      lead={<Tile icon={look.icon} tone={look.tile} />}
      end={
        <>
          {item.outcome === "rejected" && <Pill tone="urgent">No se hizo</Pill>}
          <span class={text.quieter}>{item.when}</span>
        </>
      }
      isOpen={isOpen}
      onClick={onOpen}
    >
      <span class={`${text.row} ${styles.title}`}>{look.text}</span>
      <span class={`${text.quiet} ${styles.detail}`}>{detailOf(item, look.text)}</span>
    </ListItem>
  );
};
