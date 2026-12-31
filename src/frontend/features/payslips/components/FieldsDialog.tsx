// RF-RS-60 RF-RS-63: a datum made of fields: what it says now, and since when the change counts.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { contentOf } from "../contentOf";
import { datumProblems } from "../datumProblems";
import { datumTexts } from "../datumTexts";
import { earlierText } from "../earlierText";
import { draftOf } from "../draftOf";
import type { AskProps } from "./DatumDialog";
import { DatumField } from "./DatumField";
import { FromMonth } from "./FromMonth";
import { SaveDialog } from "./SaveDialog";

export const FieldsDialog = ({ ask, month, onAnswer, onClose }: AskProps): JSX.Element => {
  const { name, ask: asked = name, why, fields } = datumTexts[ask.setting];
  const [draft, setDraft] = useState(() => draftOf(fields, ask));
  const [from, setFrom] = useState(month);
  const problems = datumProblems(ask.setting, fields, draft);
  const answer = (): void => {
    const written = contentOf(fields, draft);
    if (written) onAnswer({ from, ...written });
  };
  return (
    <SaveDialog
      {...{ title: asked, subtitle: ask.ownerName, icon: "list-checks", onClose }}
      problems={problems}
      onSave={answer}
    >
      <span class={text.quiet}>{earlierText(ask) ?? why}</span>
      {fields
        .filter(({ isKept, isAsked }) => !isKept && (isAsked?.(draft) ?? true))
        .map((field) => (
          <DatumField
            key={field.key}
            field={field}
            value={draft[field.key] ?? ""}
            onInput={(value) => setDraft({ ...draft, [field.key]: value })}
          />
        ))}
      <FromMonth {...{ month, from, isFirst: ask.version === null, onPick: setFrom }} />
    </SaveDialog>
  );
};
