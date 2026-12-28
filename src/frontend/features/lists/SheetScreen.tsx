// CU-27 RF-VP-01 RF-VP-02 RF-VP-07 RF-VP-29
import type { JSX } from "preact";
import { useRoute } from "preact-iso";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { HeadActions, useScreenTitle } from "@modules/ui-kit/client/ui/index";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { getSheetFile } from "./api";
import { SheetFacts } from "./components/SheetFacts";
import { SheetGrid } from "./components/SheetGrid";
import { SheetMissing } from "./components/SheetMissing";
import type { Sheet } from "./createSheet";
import { loadSheet } from "./loadSheet";
import styles from "./components/Sheet.module.css";

// RF-LP-18, RF-VP-05: only for whoever may download it.
const Download = ({ sheet: { data } }: { sheet: Sheet }): JSX.Element | null => {
  if (!data.fileUrl) return null;
  const download = (): void => {
    void getSheetFile(data);
    showToast({ text: `Se descargó «${data.file}»`, icon: "download" });
  };
  return <HeadActions actions={[{ label: "Descargar", icon: "download", onClick: download }]} />;
};

const Loaded = ({ sheet }: { sheet: Sheet }): JSX.Element => {
  const { supplier, file } = sheet.data;
  useScreenTitle(supplier === null ? file : `Planilla de ${supplier}`);
  return (
    <div class={styles.screen}>
      <Download sheet={sheet} />
      <SheetFacts sheet={sheet} />
      <SheetGrid key={sheet.tabAt.value} sheet={sheet} />
    </div>
  );
};

// A supplier's sheet as it came: its tabs, columns and rows, only to look at.
export const SheetScreen = (): JSX.Element | null => {
  const id = decodeURIComponent(useRoute().params["id"] ?? "");
  const sheet = useLoaded(() => loadSheet(id), [id], { isBeforePaint: true });
  if (sheet === undefined) return null;
  return typeof sheet === "string" ? <SheetMissing reason={sheet} /> : <Loaded sheet={sheet} />;
};
