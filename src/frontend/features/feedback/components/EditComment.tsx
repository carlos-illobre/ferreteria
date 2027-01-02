// CU-17 RF-EM-05 RF-GE-13 RF-GE-14
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DiscardDialog } from "@domain/DiscardButton/DiscardDialog";
import { useUnsaved } from "@lib/router/useUnsaved";
import { Field, FormDialog, Input } from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import type { ReportComment } from "@shared/feedback/types";
import { useFeedback } from "../useFeedback";

const Form = ({ comment }: { comment: ReportComment }): JSX.Element => {
  const store = useFeedback();
  const [written, setWritten] = useState(comment.text);
  const [isBusy, setIsBusy] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const said = written.trim();
  const hasChanges = (): boolean => said !== comment.text;
  useUnsaved(hasChanges);
  const close = (): void => void (store.correcting.value = null);
  const save = (): void => {
    setIsBusy(true);
    void store.correct(comment, said).then(() => setIsBusy(false));
  };
  return (
    <>
      <FormDialog
        title="Editar el comentario"
        icon="pencil"
        saveLook={{ isBusy }}
        problems={said ? [] : [{ id: "corrected-comment", name: "el comentario" }]}
        onSave={hasChanges() ? save : close}
        onClose={() => (hasChanges() ? setIsAsking(true) : close())}
      >
        <Field label="Comentario" for="corrected-comment">
          <Input
            id="corrected-comment"
            rows={4}
            maxLength={textLimits.reportComment}
            value={written}
            onInput={setWritten}
          />
        </Field>
      </FormDialog>
      {isAsking && <DiscardDialog onClose={() => setIsAsking(false)} onDiscard={close} />}
    </>
  );
};

// A comment of theirs, to correct it; it stays open until it is saved.
export const EditComment = (): JSX.Element | null => {
  const comment = useFeedback().correcting.value;
  return comment && <Form key={comment.id} comment={comment} />;
};
