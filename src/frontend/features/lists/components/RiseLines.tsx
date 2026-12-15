// CU-04 RF-LP-07
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import text from "@lib/theme/text.module.css";
import type { PriceChange } from "@shared/lists/types";
import local from "./listsText.module.css";
import styles from "./RiseLines.module.css";

// Each product with its old price struck out and the new one (docs/ux/maqueta lists.html .changes).
export const RiseLines = ({ rises }: { rises: PriceChange[] }): JSX.Element => (
  <div class={styles.changes}>
    {rises.map((rise) => (
      <div key={rise.code} class={styles.line}>
        <span class={styles.name}>{rise.name}</span>
        <span class={text.num}>
          <span class={`${text.strike} ${text.quieter}`}>{formatMoney(rise.before ?? 0)}</span>{" "}
          <span class={local.up}>{formatMoney(rise.now ?? 0)}</span>
        </span>
      </div>
    ))}
  </div>
);
