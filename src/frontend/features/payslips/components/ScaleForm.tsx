// CU-26 RF-RS-20 RF-RS-21: a new pay scale: which agreement it is of, its first month and the amounts, pasted from a sheet.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { ScaleContent } from "@modules/payslip/shared/scaleContent";
import { Notice } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { type ScaleDraft, scaleDraftOf } from "../scaleDraftOf";
import { scaleOf } from "../scaleOf";
import { AmountField } from "./AmountField";
import { DateTextField } from "./DateTextField";
import { SaveDialog } from "./SaveDialog";
import { TextField } from "./TextField";

export interface ScaleFormProps {
  scale: ScaleContent | null;
  onSave: (scale: ScaleContent) => void;
  onClose: () => void;
}

const blank: ScaleDraft = {
  name: "",
  source: "",
  from: "",
  basics: "",
  raise: "",
  recovery: "",
  windows: "",
};
const headFields = [
  { key: "name", label: "Acuerdo", placeholder: "Acuerdo del 27/10/2026", maxLength: 80 },
  { key: "source", label: "De dónde sale", placeholder: "El enlace de la circular", maxLength: 300 },
] as const;
const amountFields = [
  { key: "basics", label: "Básicos", rows: 8, maxLength: 20_000 },
  { key: "raise", label: "Aumento no remunerativo", maxLength: 600 },
  { key: "recovery", label: "Recomposición no remunerativa", maxLength: 600 },
  { key: "windows", label: "Adicional por armar vidrieras", maxLength: 600 },
] as const;

export const ScaleForm = ({ scale: now, onSave, onClose }: ScaleFormProps): JSX.Element => {
  const [draft, setDraft] = useState(now ? scaleDraftOf(now) : blank);
  const { scale, problem } = scaleOf(draft);
  const at = (key: keyof ScaleDraft) => ({
    ...{ id: `scale-${key}`, value: draft[key] },
    onInput: (value: string) => setDraft({ ...draft, [key]: value }),
  });
  return (
    <SaveDialog
      {...{ title: "Escala nueva", subtitle: "Vale para todos los meses que trae", icon: "upload", onClose }}
      width={720}
      onSave={scale && (() => onSave(scale))}
    >
      <span class={text.quiet}>
        Los básicos se pegan desde la planilla: una fila por categoría y una columna por mes. Abajo, un
        importe por mes.
      </span>
      {headFields.map(({ key, ...field }) => (
        <TextField key={key} {...field} {...at(key)} />
      ))}
      <DateTextField kind="month" label="Primer mes" {...at("from")} />
      {amountFields.map(({ key, ...field }) => (
        <AmountField key={key} {...field} {...at(key)} />
      ))}
      {problem && (
        <Notice isInline tone="urgent" icon="triangle-alert">
          {problem}
        </Notice>
      )}
    </SaveDialog>
  );
};
