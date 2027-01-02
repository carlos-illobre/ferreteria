// CU-17 RF-EM-01 RF-EM-06
import type { JSX } from "preact";
import { Field, Input, Segmented } from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import type { ReportKind } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";

export interface ReportFieldsProps {
  kind: ReportKind;
  message: string;
  onKind: (kind: ReportKind) => void;
  onMessage: (message: string) => void;
}

const kinds = (["error", "idea"] as const).map((value) => {
  const { title, icon } = reportLooks[value];
  return { value, label: title, icon };
});

// What a report says: if it is an error or an improvement, and its message (box «report-message»).
export const ReportFields = ({ kind, message, onKind, onMessage }: ReportFieldsProps): JSX.Element => (
  <>
    <Segmented options={kinds} value={kind} label="Qué es" isBlock onChange={onKind} />
    <Field label={reportLooks[kind].asked} for="report-message">
      <Input
        id="report-message"
        rows={4}
        isRoomy
        maxLength={textLimits.report}
        value={message}
        placeholder="Contalo como se lo contarías a alguien del negocio"
        onInput={onMessage}
      />
    </Field>
  </>
);
