// CU-04 RF-LP-21: «Ninguno de estos» opens a short line to tell it, never a chat.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Input } from "@modules/ui-kit/client/ui/index";
import { useUnsaved } from "@lib/router/useUnsaved";
import { otherAnswerLetters } from "@shared/lists/schemas";
import type { SheetQuestion } from "@shared/lists/sheetPathTypes";
import { usePath } from "../usePath";
import styles from "./Path.module.css";

const boxId = "path-told";

export const PathTelling = ({ question: { other } }: { question: SheetQuestion }): JSX.Element => {
  const path = usePath();
  const told = path.told.value ?? "";
  useUnsaved(() => (path.told.value ?? "").trim() !== "");
  return (
    <div class={styles.tell}>
      <label class={text.row} for={boxId}>
        Contalo en pocas palabras
      </label>
      <Input
        id={boxId}
        rows={2}
        hasFocus
        value={told}
        maxLength={otherAnswerLetters}
        onInput={(value) => (path.told.value = value)}
      />
      {other && <span class={text.quieter}>{other.example}</span>}
      <div class={styles.tellFoot}>
        <Button variant="plain" onClick={() => (path.told.value = null)}>
          Volver a las opciones
        </Button>
        <Button
          variant="primary"
          isBusy={path.sending.value === "other"}
          offWhy={told.trim() ? null : "Primero escribí cómo es."}
          onClick={path.tell}
        >
          Seguir
        </Button>
      </div>
    </div>
  );
};
