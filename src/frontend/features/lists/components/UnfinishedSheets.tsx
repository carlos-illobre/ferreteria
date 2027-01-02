// CU-04 RF-LP-02 RF-LP-21 ADR-0067 §7: «Sin terminar» in Planillas: each sheet that is not imported yet, with what it waits for, who can go on with it and the button to
// do it. Its name opens it, as any other (RF-VP-01).
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Button,
  GroupHead,
  List,
  ListItem,
  Pill,
  Tile,
  type IconName,
} from "@modules/ui-kit/client/ui/index";
import type { UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import type { SupplierList } from "@shared/lists/types";
import { listStageNote } from "../listStage";
import { useLists } from "../useLists";
import { DownloadButton, canDownload } from "./DownloadButton";
import { SheetLink } from "./SheetLink";
import styles from "./UnfinishedSheets.module.css";

type Look = [icon: IconName, tone: "brand" | "urgent" | "error", label: string];

const working: Look = ["hourglass", "brand", "Procesando"];
const asking: Look = ["circle-help", "urgent", "Falta una respuesta"];
const looks: Record<UnfinishedSheet["step"], Look> = {
  ...{ queued: working, processing: working, question: asking, older: asking, imported: working },
  noKey: ["key-round", "urgent", "Falta la clave de la IA"],
  failed: ["file-question", "error", "No se pudo leer"],
};

interface RowProps {
  sheet: UnfinishedSheet;
  // The same one as a file waiting: what its name opens, its file and whether a reader was asked for it.
  list: SupplierList | undefined;
}

const KeyButton = ({ sheet: { sheetId } }: Pick<RowProps, "sheet">): JSX.Element => {
  const lists = useLists();
  const navigate = useNavigate();
  return canDo("secrets.manage") ? (
    <Button variant="soft" size="sm" onClick={() => navigate("/secrets")}>
      Cargar la clave
    </Button>
  ) : (
    <Button variant="soft" size="sm" onClick={() => lists.openPath(sheetId)}>
      Ver qué falta
    </Button>
  );
};

const StepButtons = ({ sheet }: Pick<RowProps, "sheet">): JSX.Element | null => {
  const lists = useLists();
  const open = (): void => lists.openPath(sheet.sheetId);
  if (sheet.step === "question" || sheet.step === "older")
    return (
      <Button variant="soft" size="sm" label={`Contestar sobre ${sheet.name}`} onClick={open}>
        Contestar
      </Button>
    );
  if (sheet.step === "noKey") return <KeyButton sheet={sheet} />;
  if (sheet.step !== "failed") return null;
  return (
    <>
      <Button variant="soft" size="sm" label={`Ver por qué: ${sheet.name}`} onClick={open}>
        Ver por qué
      </Button>
      <Button size="sm" label={`Quitar ${sheet.name}`} onClick={() => lists.discard(sheet)}>
        Quitar
      </Button>
    </>
  );
};

const Name = ({ sheet, list }: RowProps): JSX.Element => {
  const name = (
    <span class={text.row} data-sheet-name>
      {sheet.name}
    </span>
  );
  return list ? <SheetLink list={list}>{name}</SheetLink> : name;
};

// RF-LP-02: one nobody could read, whose reader was asked from Anomalías.
const Asked = ({ list }: Pick<RowProps, "list">): JSX.Element | null =>
  list?.parserRequest ? (
    <span class={text.quieter}>{`Lector pedido: ${listStageNote(list) ?? ""}`}</span>
  ) : null;

const Row = ({ sheet, list }: RowProps): JSX.Element => {
  const [icon, tone, label] = looks[sheet.step];
  return (
    <ListItem
      lead={<Tile icon={icon} tone={tone === "error" ? "danger" : "brand"} />}
      end={
        <span class={styles.end}>
          <StepButtons sheet={sheet} />
          {list && canDownload(list) && <DownloadButton list={list} />}
        </span>
      }
      class={styles.row}
      isMarkable
    >
      <span class={styles.name}>
        <Name sheet={sheet} list={list} />
        <Pill tone={tone}>{label}</Pill>
      </span>
      <span class={text.quiet}>{sheet.text}</span>
      <span class={text.quieter}>{[sheet.uploadedAt, sheet.next].join(" · ")}</span>
      <Asked list={list} />
    </ListItem>
  );
};

export const UnfinishedSheets = (): JSX.Element | null => {
  const { unfinished, lists } = useLists();
  if (!unfinished.value.length) return null;
  return (
    <section class={styles.part}>
      <GroupHead isFlush>Sin terminar</GroupHead>
      <List>
        {unfinished.value.map((sheet) => (
          <Row
            key={sheet.sheetId}
            sheet={sheet}
            list={lists.value.find(({ sheetId }) => sheetId === sheet.sheetId)}
          />
        ))}
      </List>
    </section>
  );
};
