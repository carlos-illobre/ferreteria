// CU-04 RF-LP-05 RF-LP-06 RF-LP-07
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, CountUp, Empty, Pill } from "@modules/ui-kit/client/ui/index";
import type { ImportSummary } from "@shared/lists/types";
import { useLists } from "../useLists";
import { LastImport } from "./LastImport";
import { SumBox } from "./SumBox";
import { VatAsk } from "./VatAsk";
import { WaitAsk } from "./WaitAsk";
import styles from "./SummarySide.module.css";

// The first list: nothing to compare with yet (lineamientos «Planillas»).
const FirstImport = (): JSX.Element => {
  const last = useLists().lastImport.value as ImportSummary;
  return (
    <>
      <div class={styles.head}>
        <h2 class={`${text.section} ${styles.title}`}>Primera importación</h2>
        <Pill tone="outline">{`${last.supplier} · ${last.when}`}</Pill>
      </div>
      <CardBody gap="s4" class={styles.body}>
        <div class={styles.sum}>
          <SumBox label="Productos nuevos">
            <CountUp value={last.newCount} isPlain />
          </SumBox>
          <SumBox label="Renglones no leídos">
            <CountUp value={last.unreadCount} isPlain />
          </SumBox>
        </div>
        <span class={text.quiet}>
          {`Ya se pueden buscar en Productos. La próxima lista de ${last.supplier} se va a comparar con esta.`}
        </span>
      </CardBody>
    </>
  );
};

const NoLists = (): JSX.Element => (
  <div class={styles.empty}>
    <Empty icon="file-spreadsheet" title="Todavía no hay listas">
      <div class={text.quiet}>Arrastrá arriba la planilla de un proveedor o tocá «Elegir archivo».</div>
    </Empty>
  </div>
);

const sides = { summary: LastImport, vat: VatAsk, wait: WaitAsk, first: FirstImport, empty: NoLists };

// What the last import changed, or the question it is waiting for (P-12). The card pops in once;
// when what it shows changes, the new content fades up in its place.
export const SummarySide = (): JSX.Element => {
  const side = useLists().side.value;
  const first = useRef(side);
  const Side = sides[side];
  return (
    <Card tag="aside" isScroll isPop isPopBackwards class={side === first.current ? "" : styles.swapped}>
      <Side key={side} />
    </Card>
  );
};
