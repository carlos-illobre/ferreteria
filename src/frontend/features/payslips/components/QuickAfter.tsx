// RF-RS-08 RF-RS-67: what an answer may add, under its row: until when the certificate is in force. It is never compulsory.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { FormBody, FormButton, FormCheck } from "@modules/ui-kit/client/ui/index";
import { boxProblems } from "../boxProblems";
import type { DatumField as Asked } from "../datumText";
import { datumBoxId } from "../datumProblems";
import { fieldKinds } from "../fieldKinds";
import { wrongTexts } from "../wrongTexts";
import { DatumField } from "./DatumField";
import styles from "../Payslips.module.css";

export interface QuickAfterProps {
  field: Asked;
  until: string | null;
  onSave: (until: string | null) => void;
}

export const QuickAfter = ({ field, until, onSave }: QuickAfterProps): JSX.Element => {
  const now = until === null ? "" : fieldKinds.month.write(until);
  const [typed, setTyped] = useState(now);
  const { read } = fieldKinds.month;
  const problems = boxProblems([
    { id: datumBoxId(field.key), name: "el mes", typed, isOptional: true, read, wrong: wrongTexts.month },
  ]);
  return (
    <FormCheck problems={problems}>
      <div class={styles.after}>
        <FormBody>
          <DatumField field={field} value={typed} onInput={setTyped} />
        </FormBody>
        {typed.trim() !== now && (
          <FormButton isLineless onSave={() => onSave((read(typed.trim()) as string | undefined) ?? null)}>
            Guardar
          </FormButton>
        )}
      </div>
    </FormCheck>
  );
};
