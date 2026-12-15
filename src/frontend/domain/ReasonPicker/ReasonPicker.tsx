// RF-VE-08 RF-IN-08 RF-IN-12
import type { JSX } from "preact";
import { ChipGroup, Field, Input } from "@lib/ui/index";
import { OTHER_REASON } from "./reasonText";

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
  onEnter?: () => void;
}

// Always with a reason; «Otro» shows a field to write it, with the cursor in it (docs/ux/maqueta
// sales.html motivesHtml; fb.js FB.baja). Replaces features/sales/components/ReasonChips.tsx (otherId
// "sale-why", «¿Cuál?», «Escribí el motivo») and domain/WriteOff/WriteOffReasons.tsx with
// WriteOffDialog's OtherReason ("write-off-why", «¿Por qué?», «Por ejemplo: muestra para un cliente»,
// onEnter: save). The chips are now a radio group.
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
          maxLength={80}
          placeholder={props.otherPlaceholder}
          hasFocus
          focusDelay={30}
          onInput={props.onOther}
          {...(props.onEnter ? { onEnter: props.onEnter } : {})}
        />
      </Field>
    )}
  </>
);
