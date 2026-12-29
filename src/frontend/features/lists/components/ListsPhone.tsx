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
import { ViewButton } from "./ViewButton";
import { useListFile } from "./useListFile";
import styles from "./ListsPhone.module.css";

// A file whose parser was asked, or a list that parser imported, says so (RF-LP-02, RF-LP-04).
const detailOf = (list: SupplierList): string =>
  [
    list.importedAt,
    list.productCount ? countText(list.productCount, "producto", { hasThousands: true }) : "",
    (listStageNote(list) ?? "").toLowerCase(),
  ]
    .filter(Boolean)
    .join(" · ");

// The state (not for a list in force) and, under it, «Ver» (RF-VP-01) and «Descargar» (RF-LP-18).
const End = ({ list }: { list: SupplierList }): JSX.Element => (
  <span class={styles.end}>
    {list.state !== "current" && <ListStatePill list={list} />}
    <span class={styles.buttons}>
      <ViewButton list={list} />
      {canDownload(list) && <DownloadButton list={list} />}
    </span>
  </span>
);

// A list in force or a file waiting: the file's name while no parser said whose it is.
const Item = ({ list }: { list: SupplierList }): JSX.Element => {
  const lists = useLists();
  return (
    <ListItem
      lead={<ListTile list={list} />}
      end={<End list={list} />}
      onMainClick={() => lists.tellState(list)}
    >
      <span class={text.row}>{isListUnread(list) ? list.file : list.supplier}</span>
      <span class={text.quieter}>{detailOf(list)}</span>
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
  const lists = useLists().lists.value;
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
    <Lists />
    <PhonePast />
    <ImportBar />
  </Stack>
);

export const ListsPhone = (): JSX.Element => (canDo("lists.import") ? <ImportedLists /> : <SeenLists />);
