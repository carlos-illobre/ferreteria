// CU-04 RF-LP-21 ADR-0067 §7: «Sin terminar»: the sheets that are not imported yet, in words, until their own screen is built.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, CardBody, Notice } from "@modules/ui-kit/client/ui/index";
import type { UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import { useLists } from "../useLists";
import styles from "./SummarySide.module.css";

const Sheet = ({ sheet }: { sheet: UnfinishedSheet }): JSX.Element => {
  const lists = useLists();
  return (
    <>
      <Notice tone="info" icon="file-spreadsheet" isInline iconSize="m">
        <b>{sheet.file}</b>
      </Notice>
      <span class={text.row}>{sheet.text}</span>
      <span class={text.quiet}>{sheet.next}</span>
      <Button isBlock onClick={() => lists.discard(sheet)}>
        Sacar de la lista
      </Button>
    </>
  );
};

export const WaitAsk = (): JSX.Element => (
  <CardBody gap="s4" class={styles.body}>
    <h2 class={text.section}>Sin terminar</h2>
    {useLists().unfinished.value.map((sheet) => (
      <Sheet key={sheet.sheetId} sheet={sheet} />
    ))}
    <span class={text.quiet}>Mientras tanto siguen los precios de ahora.</span>
  </CardBody>
);
