// CU-04 RF-LP-05 RF-LP-06 RF-LP-07
import type { JSX } from "preact";
import { Button, Disclosure, Empty, Facts, Hero } from "@lib/ui/index";
import { changeText } from "@shared/lists/changeText";
import { useLists } from "../useLists";
import { RiseLines } from "./RiseLines";
import { VatChoice } from "./VatAsk";
import { CountThousands } from "./CountThousands";
import text from "./listsText.module.css";
import styles from "./ListsPhone.module.css";

const Total = ({ note }: { note: string }): JSX.Element => {
  const total = useLists().lists.value.reduce((sum, list) => sum + list.productCount, 0);
  return (
    <Hero label="Productos en las listas" note={note}>
      <CountThousands value={total} />
    </Hero>
  );
};

// The facts of the last import; the ones that rose the most too, as on the computer (T5: added to the
// phone mockup).
const Last = (): JSX.Element => {
  const last = useLists().data.lastImport;
  const facts = [
    ["Nuevos", String(last.newCount)],
    [
      "Cambiaron de precio",
      `${last.changedCount} (subieron ${last.upCount}, ${changeText(last.averageChange)} en promedio)`,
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

// The VAT question, with the file's sample as on the computer (T5: added to the phone mockup).
const Vat = (): JSX.Element => {
  const lists = useLists();
  const question = lists.data.vatQuestion;
  return (
    <div class={styles.stack}>
      <span class={text.row}>{`${question.file.replace(/\.\w+$/, "")}: ¿incluye IVA?`}</span>
      <VatChoice />
      <span class={text.quieter}>{question.previousNote}</span>
      <Disclosure summary="Ejemplo de la planilla" value={`${question.sample.length} renglones`}>
        <Facts rows={question.sample} />
      </Disclosure>
      <Button variant="soft" isBlock onClick={lists.confirmVat}>
        Confirmar
      </Button>
    </div>
  );
};

const First = (): JSX.Element => (
  <Total note={`${useLists().data.sample.list.supplier ?? ""} importada hoy · primera lista`} />
);

const NoLists = (): JSX.Element => (
  <Empty icon="file-spreadsheet" title="Todavía no hay listas">
    <div class={text.quiet}>Tocá «Importar archivo» y elegí la planilla de un proveedor.</div>
  </Empty>
);

const summaries = { summary: Last, vat: Vat, first: First, empty: NoLists };

export const PhoneSummary = (): JSX.Element => {
  const Summary = summaries[useLists().side.value];
  return <Summary />;
};
