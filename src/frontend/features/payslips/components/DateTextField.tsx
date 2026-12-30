// CU-26: a day or a month of a form with its label, typed or chosen on the calendar.
import type { JSX } from "preact";
import { DateInput, type DateInputProps, Field } from "@modules/ui-kit/client/ui/index";
import { shopTime } from "@shared/shopHours/shopTime";

export interface DateTextFieldProps extends Omit<DateInputProps, "today"> {
  id: string;
  isOptional?: boolean;
}

// What can be saved: people born and working in reach of the application, and months since it exists.
const limits = {
  day: { min: "1940-01-01", max: "2099-12-31" },
  month: { min: "2000-01", max: "2099-12" },
};

export const DateTextField = ({ isOptional = false, ...props }: DateTextFieldProps): JSX.Element => (
  <Field label={props.label} for={props.id} isOptional={isOptional}>
    <DateInput {...limits[props.kind ?? "day"]} {...props} today={shopTime.dayOf(new Date())} />
  </Field>
);
