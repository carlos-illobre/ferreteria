// CU-27 RF-VP-01 RF-VP-02 RF-VP-07 RF-VP-29
import type { JSX } from "preact";
import { useLocation, useRoute } from "preact-iso";
import { canDo } from "@domain/Access/canDo";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useScreenTitle, useViewport } from "@modules/ui-kit/client/ui/index";
import { SheetActions } from "./components/SheetActions";
import { SheetFacts } from "./components/SheetFacts";
import { SheetFind } from "./components/SheetFind";
import { SheetGrid } from "./components/SheetGrid";
import { SheetMissing } from "./components/SheetMissing";
import { SheetRowPanel } from "./components/SheetRowPanel";
import { SheetNone } from "./components/SheetNone";
import type { Sheet } from "./createSheet";
import type { SheetPlace } from "./sheetAddress";
import { sheetTitle } from "./sheetTexts";
import { loadSheet } from "./loadSheet";
import styles from "./components/Sheet.module.css";

// ADR-0029 §3: our prices and stock, up to date; only for whoever may have the catalogue.
const CatalogUpToDate = (): null => {
  useDeviceCatalog();
  return null;
};

const Loaded = ({ sheet, sheetId }: { sheet: Sheet; sheetId: string }): JSX.Element => {
  const { supplier, file } = sheet.data;
  // The phone's title has one line: the way back already says «Planillas».
  const isPhone = useViewport().isPhone.value;
  useScreenTitle(sheetTitle({ supplier, file }, isPhone));
  const isNone = sheet.search.words.value.length > 0 && sheet.search.matches.value.length === 0;
  return (
    <div class={styles.screen} data-sheet-screen>
      <SheetFind sheet={sheet} />
      <SheetFacts sheet={sheet} />
      <SheetActions sheet={sheet} sheetId={sheetId} />
      {canDo(...catalogReaders) && <CatalogUpToDate />}
      {isNone ? (
        <SheetNone sheet={sheet} />
      ) : (
        <SheetGrid key={`${sheet.tabAt.value}${isPhone}`} sheet={sheet} />
      )}
      <SheetRowPanel sheet={sheet} />
    </div>
  );
};

// RF-LP-23: «Ver en la planilla» opens it at a row.
const placeOf = (tab: string | undefined, row: string | undefined): SheetPlace | null =>
  tab && row ? { tab, row: Number(row) } : null;

// A supplier's sheet as it came: its tabs, columns and rows, only to look at.
export const SheetScreen = (): JSX.Element | null => {
  const id = decodeURIComponent(useRoute().params["id"] ?? "");
  const { tab, row } = useLocation().query;
  const sheet = useLoaded(() => loadSheet(id, placeOf(tab, row)), [id, tab, row], { isBeforePaint: true });
  if (sheet === undefined) return null;
  return typeof sheet === "string" ? <SheetMissing reason={sheet} /> : <Loaded sheet={sheet} sheetId={id} />;
};
