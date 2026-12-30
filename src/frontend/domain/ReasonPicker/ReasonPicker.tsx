// RF-VE-08 RF-IN-08 RF-IN-12
import type { JSX } from "preact";
import { ChipGroup, Field, Input } from "@modules/ui-kit/client/ui/index";
import { OTHER_REASON } from "./reasonText";
import { textLimits } from "@shared/bounds/textLimits";

export interface ReasonPickerProps {
  // The chips, «Otro» last.
  reasons: string[];
  reason: string;
  other: string;
  // The id of the field for «Otro» (its label points at it).
  otherId: string;
  otherLabel: string;
  otherPlaceholder: string;
  onPick: (reason: string) => void;
  onOther: (other: string) => void;
  // Enter in what is written saves the form.
  onSave?: () => void;
}

// Always with a reason; «Otro» shows a field to write it, with the cursor in it. Used by features/sales
// ReasonDialog (otherId "sale-why", «¿Cuál?», «Escribí el motivo») and domain/WriteOff WriteOffDialog
// ("write-off-why", «¿Por qué?», «Por ejemplo: muestra para un cliente», onSave). The chips are a
// radio group.
export const ReasonPicker = (props: ReasonPickerProps): JSX.Element => (
  <>
    <Field label="Motivo">
      <ChipGroup
        label="Motivo"
        options={props.reasons.map((reason) => ({ value: reason, label: reason }))}
        value={props.reason}
        onChange={props.onPick}
      />
    </Field>
    {props.reason === OTHER_REASON && (
      <Field label={props.otherLabel} for={props.otherId}>
        <Input
          id={props.otherId}
          value={props.other}
          maxLength={textLimits.reason}
          placeholder={props.otherPlaceholder}
          hasFocus
          focusDelay={30}
          onInput={props.onOther}
          onSave={props.onSave}
        />
      </Field>
    )}
  </>
);
