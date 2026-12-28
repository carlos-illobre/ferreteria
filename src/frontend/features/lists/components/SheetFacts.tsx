// CU-27 RF-VP-07 RF-VP-11 RF-VP-14
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { ChipGroup, ForeignText, Pill, Select, useViewport } from "@modules/ui-kit/client/ui/index";
import { Fill } from "@modules/ui-kit/client/ui/Slot/Fill";
import type { Sheet } from "../createSheet";
import { sheetTabOptions } from "../sheetTabOptions";
import { sheetHidden, sheetOrigin } from "../sheetTexts";
import styles from "./Sheet.module.css";

const Tabs = ({ sheet }: { sheet: Sheet }): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const { tabs } = sheet.data;
  if (tabs.length < 2) return null;
  const Choice = isPhone ? Select<string> : ChipGroup<string>;
  return (
    <Choice
      label="Hojas de la planilla"
      value={String(sheet.tabAt.value)}
      options={sheetTabOptions(sheet, isPhone)}
      onChange={(at) => sheet.chooseTab(Number(at))}
    />
  );
};

const Hidden = ({ sheet }: { sheet: Sheet }): JSX.Element | null => {
  const hidden = sheetHidden(sheet.tab.value);
  return hidden === null ? null : <span class={text.quiet}>{hidden}</span>;
};

// On the phone, whose prices these are and from which day goes in the row under the title, to leave the sheet its room.
const PhoneFacts = ({ sheet }: { sheet: Sheet }): JSX.Element => (
  <>
    <Fill name="head-more">
      <span class={styles.phoneFacts}>
        <Pill tone="urgent" icon="info">
          Precios del proveedor
        </Pill>
        <span class={text.quiet}>{sheet.data.when.split(",")[0]}</span>
      </span>
    </Fill>
    <Tabs sheet={sheet} />
    <Hidden sheet={sheet} />
  </>
);

// Its tabs, whose prices these are, and where it comes from.
const DesktopFacts = ({ sheet }: { sheet: Sheet }): JSX.Element => (
  <div class={styles.facts}>
    <Tabs sheet={sheet} />
    <Pill tone="urgent" icon="info">
      Precios del proveedor, no de venta
    </Pill>
    <Hidden sheet={sheet} />
    <span class={`${text.quiet} ${styles.origin}`}>
      <ForeignText>{sheetOrigin(sheet.data)}</ForeignText>
    </span>
  </div>
);

export const SheetFacts = ({ sheet }: { sheet: Sheet }): JSX.Element =>
  useViewport().isPhone.value ? <PhoneFacts sheet={sheet} /> : <DesktopFacts sheet={sheet} />;
