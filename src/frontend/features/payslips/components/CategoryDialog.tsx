// RF-RS-56: the category, picked from the agreement's by what the person does, never by what they are paid.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { hasWords } from "@modules/es-ar/shared/hasWords";
import { categories } from "@modules/payslip/shared/commerceScale";
import { GroupHead, SearchField } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { getScale } from "../api";
import { basicIn } from "../basicIn";
import { groupsOf } from "../groupsOf";
import { Cents } from "./Cents";
import type { AskProps } from "./DatumDialog";
import { FromMonth } from "./FromMonth";
import { OptionList } from "./OptionList";
import { SaveDialog } from "./SaveDialog";

export const CategoryDialog = ({ ask, month, onAnswer, onClose }: AskProps): JSX.Element => {
  const [picked, setPicked] = useState(String(ask.content));
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState(month);
  const scale = useLoaded(getScale)?.scale ?? null;
  const found = categories.filter(({ name, tasks }) => hasWords(`${name} ${tasks}`, query));
  const optionOf = ({ id, name, tasks }: (typeof categories)[number]) => {
    const cents = basicIn(scale, id, from);
    return { id, name, detail: tasks, end: cents !== null && <Cents cents={cents} class={text.quiet} /> };
  };
  return (
    <SaveDialog
      {...{
        title: "Categoría",
        subtitle: "Elegila por lo que hace, no por lo que cobra",
        icon: "tag",
        onClose,
      }}
      width={640}
      saveText={`Usar ${categories.find(({ id }) => id === picked)?.name ?? ""}`}
      onSave={() => onAnswer({ from, content: picked })}
    >
      <SearchField value={query} placeholder="Buscá por tarea o por nombre" onInput={setQuery} />
      {groupsOf(found, ({ group }) => group).map(([group, rows]) => (
        <div key={group}>
          <GroupHead isFlush>{group}</GroupHead>
          <OptionList label={group} options={rows.map(optionOf)} picked={picked} onPick={setPicked} />
        </div>
      ))}
      <FromMonth {...{ month, from, isFirst: ask.version === null, onPick: setFrom }} />
    </SaveDialog>
  );
};
