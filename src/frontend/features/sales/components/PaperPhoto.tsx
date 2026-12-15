// CU-10 RF-VE-05
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { Disclosure } from "@lib/ui/index";
import type { Paper } from "../createPaper";
import { Notebook } from "./Notebook";
import text from "@lib/theme/text.module.css";
import styles from "./PaperDialog.module.css";

// The page while it is read; then folded, saying how many sales were read (sales.html photo).
export const PaperPhoto = ({ paper }: { paper: Paper }): JSX.Element | null => {
  const page = paper.page.value;
  if (!page) return null;
  if (paper.photo.value === "reading")
    return (
      <div class={styles.photoRow}>
        <Notebook page={page} isReading isShort />
        <span class={text.quiet}>Leyendo la hoja…</span>
      </div>
    );
  return (
    <Disclosure
      summary="La foto"
      value={`Se leyeron ${countText(page.lines.length, "venta")} · revisá las marcadas`}
    >
      <Notebook page={page} />
    </Disclosure>
  );
};
