// RF-RS-60 RF-RS-63: since which month what is filled in counts. The first time, this one; a change picks it.
import type { JSX } from "preact";
import { DateField, Field, Notice } from "@modules/ui-kit/client/ui/index";
import { shopTime } from "@shared/shopHours/shopTime";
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
      <DateField
        {...{ kind: "month", id: "from-month", label: "Desde qué mes vale", value: from, onPick }}
        {...{ today: shopTime.dayOf(new Date()), min: month, max: monthsFrom(month, 12).at(-1) }}
      />
    </Field>
  );
