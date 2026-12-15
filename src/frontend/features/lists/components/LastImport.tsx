// CU-04 RF-LP-07
import type { JSX } from "preact";
import { Disclosure, Help, Pill } from "@lib/ui/index";
import { changeText } from "@shared/lists/changeText";
import { useLists } from "../useLists";
import { RiseLines } from "./RiseLines";
import { SumBox } from "./SumBox";
import { CountThousands } from "./CountThousands";
import text from "./listsText.module.css";
import styles from "./SummarySide.module.css";

const Counts = (): JSX.Element => {
  const last = useLists().data.lastImport;
  return (
    <div class={styles.sum}>
      <SumBox label="Nuevos">
        <CountThousands value={last.newCount} />
      </SumBox>
      <SumBox label="Cambiaron de precio">
        <CountThousands value={last.changedCount} />
      </SumBox>
      <SumBox
        label="Ya no están"
        help={
          <Help title="Discontinuados">
            Quedan discontinuados: se ven en el catálogo con una marca, pero no se borran.
          </Help>
        }
      >
        <CountThousands value={last.goneCount} />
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
        <CountThousands value={last.unreadCount} />
      </SumBox>
    </div>
  );
};

// What the last list changed: new, changed, gone and unread, and the ones that rose the most (CU-04 step 5).
export const LastImport = (): JSX.Element => {
  const last = useLists().data.lastImport;
  return (
    <>
      <div class={styles.head}>
        <h2 class={`${text.section} ${styles.title}`}>Última importación</h2>
        <Pill tone="outline">{`${last.supplier} · ${last.when}`}</Pill>
      </div>
      <div class={styles.body}>
        <Counts />
        <div class={styles.row}>
          <span class={text.row}>Subieron en promedio</span>
          <Pill tone="urgent" icon="trending-up" class={text.num}>
            {changeText(last.averageChange)}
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
      </div>
    </>
  );
};
