// CU-27 RF-VP-19: no row of the open tab matches: whether another tab has some.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Empty } from "@modules/ui-kit/client/ui/index";
import type { Sheet } from "../createSheet";
import styles from "./Sheet.module.css";

const Elsewhere = ({ sheet }: { sheet: Sheet }): JSX.Element => {
  const { tabs } = sheet.data;
  const at = sheet.search.counts.value.findIndex((count) => count > 0);
  if (at >= 0)
    return (
      <Button variant="soft" onClick={() => sheet.chooseTab(at)}>
        {`Ver en «${tabs[at]?.name}»`}
      </Button>
    );
  return (
    <span class={text.quiet}>
      {tabs.length > 1
        ? "Tampoco en las otras hojas de la planilla."
        : "Probá con menos palabras o con el código."}
    </span>
  );
};

export const SheetNone = ({ sheet }: { sheet: Sheet }): JSX.Element => (
  <div class={`${styles.box} ${styles.isEmpty}`}>
    <Empty icon="search-x" title={`Ninguna fila tiene «${sheet.search.query.value.trim()}»`}>
      <Elsewhere sheet={sheet} />
    </Empty>
  </div>
);
