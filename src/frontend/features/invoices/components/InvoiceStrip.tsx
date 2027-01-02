// CU-15 RF-CO-04 RF-GE-09, ADR-0034 §9: how the reading of an invoice goes, over its photo or its form.
import type { JSX } from "preact";
import type { FormStep } from "@domain/LiveReading/formReading";
import { liveSaid, type LiveWords } from "@domain/LiveReading/liveStage";
import { ReadingStrip, type ReadingStripProps } from "@domain/LiveReading/ReadingStrip";
import type { InvoiceForm } from "../createInvoiceForm";

const words: LiveWords = { looking: "Mirando la factura…", one: "" };

// With the form in sight, why it is not filled.
const cutTexts: Partial<Record<FormStep, string>> = {
  failed: "No se pudo leer la foto",
  cut: "La lectura se cortó",
  stopped: "Dejaste de leer la foto: cargala a mano",
};

// What the row says; null: nothing of the reading is to be said.
const stripOf = ({
  reading,
  draft,
}: InvoiceForm): Pick<ReadingStripProps, "state" | "cutText" | "said"> | null => {
  const step = reading.step.value;
  if (step === "reading")
    return { state: "reading", cutText: "", said: liveSaid(reading.stage.value, words) };
  const cutText = draft.value && cutTexts[step];
  return cutText ? { state: "cut", cutText, said: "La factura no se leyó." } : null;
};

export const InvoiceStrip = ({ form }: { form: InvoiceForm }): JSX.Element | null => {
  const strip = stripOf(form);
  if (!strip) return null;
  const { stage, read } = form.reading;
  return (
    <ReadingStrip
      {...strip}
      stage={stage.value}
      words={words}
      onStop={form.stop}
      onRetry={() => void read()}
    />
  );
};
