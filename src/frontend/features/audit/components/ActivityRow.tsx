// P-21 RF-AU-19: one entry of the list: the icon and tone of its type, what was done, by whom and to whom (what the
// phrase does not already say), when, and «No se hizo» when it was not done.
import type { JSX } from "preact";
import { ListItem, Pill, Tile } from "@modules/ui-kit/client/ui/index";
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

const detailOf = (item: ActivityItem, phrase: string): string =>
  [item.who.name, ...item.shown.map(targetLabel).filter((label) => !phrase.includes(label))].join(" · ");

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
