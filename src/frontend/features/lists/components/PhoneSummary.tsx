// CU-04 RF-LP-05 RF-LP-06 RF-LP-07
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, CountUp, Disclosure, Empty, Facts, Hero, Stack } from "@modules/ui-kit/client/ui/index";
import { changeText } from "@shared/lists/changeText";
import type { ImportSummary, VatQuestion } from "@shared/lists/types";
import { useLists } from "../useLists";
import { RiseLines } from "./RiseLines";
import { VatChoice } from "./VatAsk";
import { WaitAsk } from "./WaitAsk";
import styles from "./ListsPhone.module.css";

const Total = ({ note }: { note: string }): JSX.Element => {
  return (
    <Hero label="Productos en las listas" note={note}>
      <CountUp value={useLists().productCount.value} isPlain />
    </Hero>
  );
};

// The facts of the last import; the ones that rose the most too, as on the computer.
const Last = (): JSX.Element => {
  const last = useLists().lastImport.value as ImportSummary;
  const facts = [
    ["Nuevos", String(last.newCount)],
    [
      "Cambiaron de precio",
      `${last.changedCount} (subieron ${last.upCount}, ${changeText(last.averageChange ?? 0)} en promedio)`,
    ],
    ["Ya no están", `${last.goneCount} (quedan discontinuados)`],
    ["Renglones no leídos", String(last.unreadCount)],
  ] as const;
  return (
    <>
      <Total note={`${last.supplier} importada ${last.when}`} />
      <Disclosure summary="Última importación" value={`${last.supplier} · ${last.when}`}>
        <Facts rows={facts} />
        <div class={styles.rises}>
          <span class={text.quiet}>Los que más subieron</span>
          <RiseLines rises={last.topRises} />
        </div>
      </Disclosure>
    </>
  );
};

// The VAT question, with the file's sample as on the computer.
const Vat = (): JSX.Element => {
  const lists = useLists();
  const question = lists.vatQuestion.value as VatQuestion;
  return (
    <Stack>
      <span class={text.row}>{`${question.file.replace(/\.\w+$/, "")}: ¿incluye IVA?`}</span>
      <VatChoice />
      <span class={text.quieter}>{question.previousNote}</span>
      <Disclosure
        summary="Ejemplo de la planilla"
        value={countText(question.sample.length, "renglón", { many: "renglones" })}
      >
        <Facts rows={question.sample} />
      </Disclosure>
      <Button variant="soft" isBlock onClick={lists.confirmVat}>
        Confirmar
      </Button>
    </Stack>
  );
};

const First = (): JSX.Element => {
  const last = useLists().lastImport.value as ImportSummary;
  return <Total note={`${last.supplier} importada ${last.when} · primera lista`} />;
};

const NoLists = (): JSX.Element => (
  <Empty icon="file-spreadsheet" title="Todavía no hay listas">
    <div class={text.quiet}>Tocá «Importar archivo» y elegí la planilla de un proveedor.</div>
  </Empty>
);

const summaries = { summary: Last, vat: Vat, wait: WaitAsk, first: First, empty: NoLists };

export const PhoneSummary = (): JSX.Element => {
  const Summary = summaries[useLists().side.value];
  return <Summary />;
};
