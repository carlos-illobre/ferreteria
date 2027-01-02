// CU-04 RF-LP-05 RF-LP-06 RF-LP-07
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { CountUp, Disclosure, Empty, Facts, Hero } from "@modules/ui-kit/client/ui/index";
import { changeText } from "@shared/lists/changeText";
import type { ImportSummary } from "@shared/lists/types";
import { useLists } from "../useLists";
import { RiseLines } from "./RiseLines";
import { PhoneReceived } from "./ReceivedCard";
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

const First = (): JSX.Element => {
  const last = useLists().lastImport.value as ImportSummary;
  return <Total note={`${last.supplier} importada ${last.when} · primera lista`} />;
};

const NoLists = (): JSX.Element => (
  <Empty icon="file-spreadsheet" title="Todavía no hay listas">
    <div class={text.quiet}>Tocá «Importar archivo» y elegí la planilla de un proveedor.</div>
  </Empty>
);

const summaries = { summary: Last, received: PhoneReceived, first: First, empty: NoLists };

export const PhoneSummary = (): JSX.Element => {
  const Summary = summaries[useLists().side.value];
  return <Summary />;
};
