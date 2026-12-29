// RF-RS-60 RF-RS-63: since which month what is filled in counts. The first time, this one; a change picks it.
import type { JSX } from "preact";
import { Field, Notice, Select } from "@modules/ui-kit/client/ui/index";
import { monthsFrom } from "../monthsFrom";
import { monthWords } from "../monthWords";

export interface FromMonthProps {
  // The first one without an issued receipt (RF-RS-63).
  month: string;
  from: string;
  isFirst: boolean;
  onPick: (month: string) => void;
}

export const FromMonth = ({ month, from, isFirst, onPick }: FromMonthProps): JSX.Element =>
  isFirst ? (
    <Notice isInline icon="info">
      {`Vale desde ${monthWords(month)}. No se vuelve a preguntar.`}
    </Notice>
  ) : (
    <Field label="Desde qué mes vale" for="from-month">
      <Select
        id="from-month"
        label="Desde qué mes vale"
        value={from}
        options={monthsFrom(month, 12).map((value) => ({ value, label: monthWords(value) }))}
        onChange={onPick}
      />
    </Field>
  );
