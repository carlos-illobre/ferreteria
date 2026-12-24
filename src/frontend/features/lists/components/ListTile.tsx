// CU-04 RF-LP-04
import type { JSX } from "preact";
import { Tile } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { isListUnread } from "../isListUnread";

// A file no reader could take shows so in red.
export const ListTile = ({ list }: { list: SupplierList }): JSX.Element =>
  isListUnread(list) ? <Tile icon="file-question" tone="danger" /> : <Tile icon="file-spreadsheet" />;
