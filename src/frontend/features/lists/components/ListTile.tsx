// CU-04 RF-LP-04
import type { JSX } from "preact";
import { Tile } from "@lib/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { isListUnread } from "../isListUnread";
import { ListsIcon } from "./ListsIcon";
import styles from "./ListTile.module.css";

// A file no reader could take shows so in red.
export const ListTile = ({ list }: { list: SupplierList }): JSX.Element =>
  isListUnread(list) ? (
    <span class={styles.unread}>
      <ListsIcon name="file-question" />
    </span>
  ) : (
    <Tile icon="file-spreadsheet" />
  );
