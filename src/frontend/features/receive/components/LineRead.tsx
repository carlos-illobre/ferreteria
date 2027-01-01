// CU-13 RF-CO-02 RF-GE-09
import type { JSX } from "preact";
import { Button, Pill } from "@modules/ui-kit/client/ui/index";
import type { NoteRow } from "../createReceive";
import { useReceive } from "../useReceive";
import { keepCursor } from "./keepCursor";
import styles from "./LineRead.module.css";

// RF-CO-10: picked or checked by the person, it can still be another.
const Change = ({ line }: { line: NoteRow }): JSX.Element => {
  const receive = useReceive();
  return (
    <Button
      variant="plain"
      size="sm"
      class={styles.change}
      label={`Cambiar: ${line.readText}`}
      onClick={(event) => {
        keepCursor(event);
        receive.leaveOption(line);
      }}
    >
      Cambiar
    </Button>
  );
};

const isChangeable = ({ productId, match, options }: NoteRow): boolean =>
  productId !== null && match === null && options.length > 0;

// Under the product, how the photo said it; and, read again after a cut, that it may be one already there: none goes by itself.
export const LineRead = ({ line }: { line: NoteRow }): JSX.Element => (
  <>
    {line.readText && <span class={styles.read}>{`Leído: «${line.readText}»`}</span>}
    {line.mayRepeat && (
      <Pill size="sm" tone="urgent" class={styles.repeat}>
        Puede estar repetido
      </Pill>
    )}
    {isChangeable(line) && <Change line={line} />}
  </>
);
