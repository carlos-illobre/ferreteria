// CU-13 RF-CO-02 RF-GE-09
import type { JSX } from "preact";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { NoteRow } from "../createReceive";
import styles from "./LineRead.module.css";

// Under the product, how the photo said it; and, read again after a cut, that it may be one already there: none goes by itself.
export const LineRead = ({ line }: { line: NoteRow }): JSX.Element => (
  <>
    {line.readText && <span class={styles.read}>{`Leído: «${line.readText}»`}</span>}
    {line.mayRepeat && (
      <Pill size="sm" tone="urgent" class={styles.repeat}>
        Puede estar repetido
      </Pill>
    )}
  </>
);
