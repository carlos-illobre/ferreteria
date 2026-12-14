// CU-08 CU-11 RF-IN-08 RF-IN-12 RNF-08
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Chip, Field } from "@lib/ui/index";
import styles from "./WriteOff.module.css";

export interface WriteOffReasonsProps {
  reason: string;
  onPick: (reason: string) => void;
}

const REASONS = ["Rota", "Vencida", "Uso interno", "Otro"];

// RF-IN-08: always with a reason; «Otro» (RF-IN-12) moves the cursor to write it.
export const WriteOffReasons = ({ reason, onPick }: WriteOffReasonsProps): JSX.Element => {
  useEffect(() => {
    const timer = setTimeout(
      () => reason === "Otro" && document.getElementById("write-off-why")?.focus(),
      30,
    );
    return () => clearTimeout(timer);
  }, [reason]);
  return (
    <Field label="Motivo">
      <div class={styles.chips} role="radiogroup">
        {REASONS.map((each) => (
          <Chip key={each} isSelected={each === reason} onClick={() => onPick(each)}>
            {each}
          </Chip>
        ))}
      </div>
    </Field>
  );
};
