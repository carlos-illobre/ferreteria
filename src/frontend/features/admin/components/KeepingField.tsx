// CU-21 RF-AU-16: one number of the activity record in its tile, as a parameter of Administración: its name, the
// field with its unit and, under it, its range and initial value; once changed, the way back to it.
import type { JSX } from "preact";
import { Button, ErrorText, Input } from "@modules/ui-kit/client/ui/index";
import type { AuditKeepingNumber } from "@shared/audit/keepingTypes";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./AuditKeepingCard.module.css";

const looks = {
  years: { name: "Se guarda", unit: "años" },
  checkDays: { name: "Se revisa cada", unit: "días" },
};

export interface KeepingFieldProps {
  id: keyof typeof looks;
  number: AuditKeepingNumber;
  typed: string;
  onType: (text: string) => void;
}

// A whole number within its range, or null.
export const keepingValue = ({ min, max }: AuditKeepingNumber, text: string): number | null => {
  const value = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
  return value >= min && value <= max ? value : null;
};

const Foot = ({ id, number, typed, onType }: KeepingFieldProps): JSX.Element => {
  if (typed === String(number.value) || typed === String(number.initial))
    return (
      <span class={styles.range}>{`Entre ${number.min} y ${number.max} · Inicial ${number.initial}`}</span>
    );
  return (
    <Button
      variant="plain"
      size="sm"
      icon="rotate-ccw"
      class={styles.back}
      onClick={() => onType(String(number.initial))}
    >
      {`Volver a ${number.initial} ${looks[id].unit}`}
    </Button>
  );
};

export const KeepingField = (props: KeepingFieldProps): JSX.Element => {
  const { id, number, typed, onType } = props;
  const look = looks[id];
  const isValid = keepingValue(number, typed) !== null;
  const isChanged = typed !== String(number.value);
  return (
    <div class={`${styles.cell} ${isChanged ? styles.isChanged : ""}`}>
      <span class={styles.name}>{look.name}</span>
      <div class={styles.fieldFoot}>
        <Input
          value={typed}
          label={look.name}
          maxLength={textLimits.number}
          isNumeric
          inputMode="numeric"
          isInvalid={!isValid}
          groupClass={styles.group}
          suffix={look.unit}
          onInput={onType}
        />
        <Foot {...props} />
        {!isValid && <ErrorText>{`Tiene que estar entre ${number.min} y ${number.max}`}</ErrorText>}
      </div>
    </div>
  );
};
