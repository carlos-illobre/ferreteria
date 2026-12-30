// RF-RS-57: what the part of the pay over the agreement is. As a voluntary one, its amount is confirmed once and for good.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { WorkedExtra } from "@modules/payslip/shared/payrollViews";
import type { Contents } from "@modules/payslip/shared/settings";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { getExtra } from "../api";
import { agreedKindProblems } from "../agreedKindProblems";
import { datumTexts } from "../datumTexts";
import { formatCents } from "../formatCents";
import type { AskProps } from "./DatumDialog";
import { FromMonth } from "./FromMonth";
import { OptionList } from "./OptionList";
import { SaveDialog } from "./SaveDialog";

const options = [
  {
    ...{ id: "onAccount", name: "A cuenta de futuros aumentos" },
    detail: "Cuando sube el convenio, esta parte baja. Lo acordado queda igual.",
  },
  {
    ...{ id: "voluntary", name: "Adicional voluntario" },
    detail: "Cuando sube el convenio, esta parte queda. El sueldo sube.",
  },
];

// Undefined while it is not known, or when it is not the one picked.
const Voluntary = ({ worked }: { worked: WorkedExtra | undefined }): JSX.Element | null => {
  if (!worked) return null;
  return worked.lacking.length > 0 ? (
    <Notice isInline tone="urgent" icon="triangle-alert">
      {`Primero hay que confirmar: ${worked.lacking.map((id) => datumTexts[id].name).join(", ")}.`}
    </Notice>
  ) : (
    <Notice isInline icon="info">
      {`Queda fijo en ${formatCents(Number(worked.extra))} por mes, en bruto.`}
    </Notice>
  );
};

const kindOf = (content: unknown): string | null => (content as Contents["agreedKind"] | null)?.kind ?? null;

const answerOf = (kind: string | null, worked: WorkedExtra | undefined): unknown => {
  if (kind === "onAccount") return { kind };
  const isKnown = kind === "voluntary" && worked?.lacking.length === 0;
  return isKnown ? { kind, extra: worked.extra, pay: worked.pay } : null;
};

export const AgreedKindDialog = ({ ask, month, onAnswer, onClose }: AskProps): JSX.Element => {
  const [kind, setKind] = useState(kindOf(ask.content));
  const [from, setFrom] = useState(month);
  const worked = useLoaded(() => getExtra(ask.ownerId, from), [from]);
  const content = answerOf(kind, worked);
  const title = String(datumTexts.agreedKind.ask);
  return (
    <SaveDialog
      {...{ title, subtitle: ask.ownerName, icon: "list-checks", onClose }}
      problems={agreedKindProblems(kind, worked)}
      onSave={() => onAnswer({ from, content })}
    >
      <OptionList id="agreed-kind" label={title} options={options} picked={kind} onPick={setKind} />
      <Voluntary worked={kind === "voluntary" ? worked : undefined} />
      <FromMonth {...{ month, from, isFirst: ask.version === null, onPick: setFrom }} />
    </SaveDialog>
  );
};
