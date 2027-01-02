// CU-04 RF-LP-20 ADR-0067 §5 §6: a sheet that could be read but leaves doubts, in words, until its own screen is built.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, CardBody, Facts, Notice } from "@modules/ui-kit/client/ui/index";
import type { SheetControl, SupplierList } from "@shared/lists/types";
import { useLists } from "../useLists";
import styles from "./SummarySide.module.css";

const Differences = ({ control }: { control: SheetControl }): JSX.Element => (
  <Facts
    rows={control.differences.map(({ product, what, recipe, reader }) => [
      `${product} · ${what}`,
      `Receta: ${recipe}. Lector: ${reader}`,
    ])}
  />
);

export const WaitAsk = (): JSX.Element | null => {
  const lists = useLists();
  const waiting = lists.waiting.value as SupplierList;
  const wait = waiting.wait;
  if (!wait) return null;
  return (
    <CardBody gap="s4" class={styles.body}>
      <h2 class={text.section}>{`¿Importar la lista de ${wait.supplier}?`}</h2>
      <Notice tone="info" icon="file-spreadsheet" isInline iconSize="m">
        <b>{waiting.file}</b>
      </Notice>
      {wait.doubts.map((doubt) => (
        <span key={doubt} class={text.row}>
          {doubt}
        </span>
      ))}
      {wait.control && <Differences control={wait.control} />}
      <span class={text.quiet}>Mientras tanto siguen los precios de ahora.</span>
      <Button variant="primary" isBlock onClick={lists.discardWaiting}>
        No importar
      </Button>
      <Button isBlock onClick={lists.importWaiting}>
        Importar igual
      </Button>
    </CardBody>
  );
};
