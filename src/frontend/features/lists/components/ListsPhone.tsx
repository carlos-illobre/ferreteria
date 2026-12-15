// CU-04 RF-LP-01 RF-LP-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import text from "@lib/theme/text.module.css";
import { ActionBar, Button, Card, CardBody, List, ListItem, Stack } from "@lib/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { useLists } from "../useLists";
import { isListUnread } from "../isListUnread";
import { ListTile } from "./ListTile";
import { ListStatePill } from "./ListStatePill";
import { PhonePast } from "./PhonePast";
import { PhoneSummary } from "./PhoneSummary";
import { useListFile } from "./useListFile";

const detailOf = (list: SupplierList): string =>
  list.productCount
    ? `${list.importedAt} · ${countText(list.productCount, "producto", { hasThousands: true })}`
    : list.importedAt;

// A list in force or a file waiting: the file's name while no reader said whose it is.
const Item = ({ list }: { list: SupplierList }): JSX.Element => {
  const lists = useLists();
  return (
    <ListItem
      lead={<ListTile list={list} />}
      end={list.state === "current" ? undefined : <ListStatePill state={list.state} />}
      onClick={() => lists.tellState(list)}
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

// The phone: the summary on top, then the lists and the past imports (docs/ux/maqueta/phone/lists).
export const ListsPhone = (): JSX.Element => {
  const lists = useLists().lists.value;
  return (
    <Stack>
      <Card>
        <CardBody gap="none">
          <PhoneSummary />
        </CardBody>
      </Card>
      {lists.length > 0 && (
        <List>
          {lists.map((list) => (
            <Item key={list.file} list={list} />
          ))}
        </List>
      )}
      <PhonePast />
      <ImportBar />
    </Stack>
  );
};
