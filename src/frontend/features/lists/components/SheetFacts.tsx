// CU-27 RF-VP-07 RF-VP-11 RF-VP-14
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { ChipGroup, ForeignText, Pill } from "@modules/ui-kit/client/ui/index";
import type { Sheet } from "../createSheet";
import { sheetHidden, sheetOrigin } from "../sheetTexts";
import styles from "./Sheet.module.css";

const Tabs = ({ sheet }: { sheet: Sheet }): JSX.Element | null => {
  const { tabs } = sheet.data;
  if (tabs.length < 2) return null;
  return (
    <ChipGroup
      label="Hojas de la planilla"
      value={String(sheet.tabAt.value)}
      options={tabs.map(({ name }, at) => ({ value: String(at), label: name }))}
      onChange={(at) => sheet.chooseTab(Number(at))}
    />
  );
};

// Its tabs, whose prices these are, and where it comes from.
export const SheetFacts = ({ sheet }: { sheet: Sheet }): JSX.Element => {
  const hidden = sheetHidden(sheet.tab.value);
  return (
    <div class={styles.facts}>
      <Tabs sheet={sheet} />
      <Pill tone="urgent" icon="info">
        Precios del proveedor, no de venta
      </Pill>
      {hidden && <span class={text.quiet}>{hidden}</span>}
      <span class={`${text.quiet} ${styles.origin}`}>
        <ForeignText>{sheetOrigin(sheet.data)}</ForeignText>
      </span>
    </div>
  );
};
