// CU-04 RF-LP-07
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { CardBody, CountUp, Disclosure, Help, Pill } from "@modules/ui-kit/client/ui/index";
import { changeText } from "@shared/lists/changeText";
import type { ImportSummary } from "@shared/lists/types";
import { useLists } from "../useLists";
import { RiseLines } from "./RiseLines";
import { SumBox } from "./SumBox";
import styles from "./SummarySide.module.css";

// Shown only on the side «summary»: there is a last import.
const useLast = (): ImportSummary => useLists().lastImport.value as ImportSummary;

const Counts = (): JSX.Element => {
  const last = useLast();
  return (
    <div class={styles.sum}>
      <SumBox label="Nuevos">
        <CountUp value={last.newCount} isPlain />
      </SumBox>
      <SumBox label="Cambiaron de precio">
        <CountUp value={last.changedCount} isPlain />
      </SumBox>
      <SumBox
        label="Ya no están"
        help={
          <Help title="Discontinuados">
            Quedan discontinuados: se ven en el catálogo con una marca, pero no se borran.
          </Help>
        }
      >
        <CountUp value={last.goneCount} isPlain />
      </SumBox>
      <SumBox
        label="Renglones no leídos"
        help={
          <Help title="No leídos">
            Renglones de la planilla que no parecen productos (títulos, notas). Si alguno era un producto,
            avisá en Anomalías.
          </Help>
        }
      >
        <CountUp value={last.unreadCount} isPlain />
      </SumBox>
    </div>
  );
};

// What the last list changed: new, changed, gone and unread, and the ones that rose the most (CU-04 step 5).
export const LastImport = (): JSX.Element => {
  const last = useLast();
  return (
    <>
      <div class={styles.head}>
        <h2 class={`${text.section} ${styles.title}`}>Última importación</h2>
        <Pill tone="outline">{`${last.supplier} · ${last.when}`}</Pill>
      </div>
      <CardBody gap="s4" class={styles.body}>
        <Counts />
        <div class={styles.row}>
          <span class={text.row}>Subieron en promedio</span>
          <Pill tone="urgent" icon="trending-up" class={text.num}>
            {changeText(last.averageChange ?? 0)}
          </Pill>
        </div>
        <Disclosure
          summary="Los que más subieron"
          value={`${last.topRises.length} de ${last.upCount} que subieron`}
          isInCard
          isOpen
        >
          <RiseLines rises={last.topRises} />
        </Disclosure>
      </CardBody>
    </>
  );
};
