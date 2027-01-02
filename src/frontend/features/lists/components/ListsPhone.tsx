// CU-04 RF-LP-01 RF-LP-02 RF-LP-04 RF-LP-07 RF-LP-08 RF-LP-18
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { countText } from "@modules/es-ar/shared/countText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  ActionBar,
  Button,
  Card,
  CardBody,
  Empty,
  List,
  ListItem,
  Stack,
} from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { listStageNote } from "../listStage";
import { useLists } from "../useLists";
import { isListUnread } from "../isListUnread";
import { DownloadButton, canDownload } from "./DownloadButton";
import { ListTile } from "./ListTile";
import { ListStatePill } from "./ListStatePill";
import { PhonePast } from "./PhonePast";
import { PhoneSummary } from "./PhoneSummary";
import { SheetLink } from "./SheetLink";
import { UnfinishedSheets } from "./UnfinishedSheets";
import { VatButton } from "./VatButton";
import { useListFile } from "./useListFile";
import styles from "./ListsPhone.module.css";

// A file whose parser was asked, or a list that parser imported, says so (RF-LP-02, RF-LP-04).
const detailOf = (list: SupplierList): string =>
  [
    list.importedAt,
    list.vat?.label ?? "",
    list.productCount ? countText(list.productCount, "producto", { hasThousands: true }) : "",
    (listStageNote(list) ?? "").toLowerCase(),
  ]
    .filter(Boolean)
    .join(" · ");

// The state (not for a list in force) and, under it, «Descargar» (RF-LP-18).
const End = ({ list }: { list: SupplierList }): JSX.Element => (
  <span class={styles.end}>
    {list.state !== "current" && <ListStatePill list={list} />}
    <span class={styles.buttons}>
      <VatButton list={list} />
      {canDownload(list) && <DownloadButton list={list} />}
    </span>
  </span>
);

// The details of a file waiting for a parser tell why (tellState); those of a list in force open the sheet with its name.
const WaitingDetails = ({ list }: { list: SupplierList }): JSX.Element => {
  const lists = useLists();
  return (
    <button type="button" class={`${text.quieter} ${styles.why}`} onClick={() => lists.tellState(list)}>
      {detailOf(list)}
    </button>
  );
};

// A list in force or a file waiting: the file's name while no parser said whose it is. The name opens the sheet (RF-VP-01).
const Item = ({ list }: { list: SupplierList }): JSX.Element => {
  const isUnread = isListUnread(list);
  return (
    <ListItem lead={<ListTile list={list} />} end={<End list={list} />}>
      <SheetLink list={list}>
        <span class={text.row} data-sheet-name>
          {isUnread ? list.file : list.supplier}
        </span>
        {!isUnread && <span class={text.quieter}>{detailOf(list)}</span>}
      </SheetLink>
      {isUnread && <WaitingDetails list={list} />}
    </ListItem>
  );
};

// No zone to drop a file on the phone: the bar opens the file chooser (lineamientos «Planillas»).
const ImportBar = (): JSX.Element => {
  const picker = useListFile();
  return (
    <ActionBar>
      <Button variant="primary" size="lg" isBlock onClick={picker.open}>
        Importar archivo
      </Button>
      {picker.input}
    </ActionBar>
  );
};

const Lists = (): JSX.Element | null => {
  const lists = useLists().inTable.value;
  if (!lists.length) return null;
  return (
    <List>
      {lists.map((list) => (
        <Item key={list.file} list={list} />
      ))}
    </List>
  );
};

// RF-VP-31: whoever only sees the sheets has the lists, and nothing to import with.
const SeenLists = (): JSX.Element =>
  useLists().lists.value.length ? <Lists /> : <Empty icon="inbox" title="Ninguna lista vigente" />;

// The summary on top, then the lists and the past imports.
const ImportedLists = (): JSX.Element => (
  <Stack>
    <Card>
      <CardBody gap="none">
        <PhoneSummary />
      </CardBody>
    </Card>
    <UnfinishedSheets />
    <Lists />
    <PhonePast />
    <ImportBar />
  </Stack>
);

export const ListsPhone = (): JSX.Element => (canDo("lists.import") ? <ImportedLists /> : <SeenLists />);
