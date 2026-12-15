// CU-10 RF-VE-08
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Chip, Field, Input } from "@lib/ui/index";
import styles from "./SalesDialog.module.css";

export const OTHER = "Otro";
const REASONS = ["Se cobró mal", "Se arrepintió", "Vino fallado", OTHER];
export const firstReason = REASONS[0] as string;

export interface ReasonChipsProps {
  reason: string;
  other: string;
  onPick: (reason: string) => void;
  onOther: (other: string) => void;
}

// Always with a reason; «Otro» moves the cursor to write it (sales.html motivesHtml).
export const ReasonChips = ({ reason, other, onPick, onOther }: ReasonChipsProps): JSX.Element => {
  useEffect(() => {
    const timer = setTimeout(() => reason === OTHER && document.getElementById("sale-why")?.focus(), 30);
    return () => clearTimeout(timer);
  }, [reason]);
  return (
    <>
      <Field label="Motivo">
        <div class={styles.chips}>
          {REASONS.map((each) => (
            <Chip key={each} isSelected={each === reason} onClick={() => onPick(each)}>
              {each}
            </Chip>
          ))}
        </div>
      </Field>
      {reason === OTHER && (
        <Field label="¿Cuál?" for="sale-why">
          <Input
            id="sale-why"
            value={other}
            maxLength={80}
            placeholder="Escribí el motivo"
            onInput={onOther}
          />
        </Field>
      )}
    </>
  );
};
