// CU-17 RF-EM-05 RF-EM-08 RF-GE-14
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import {
  Button,
  ConfirmDialog,
  Field,
  ForeignText,
  FormButton,
  FormCheck,
  Input,
} from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import type { Report, ReportComment } from "@shared/feedback/types";
import { useFeedback } from "../useFeedback";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./Comments.module.css";

// What only its author has: to correct it, and to delete it, which asks first.
const OwnButtons = ({ comment }: { comment: ReportComment }): JSX.Element => {
  const store = useFeedback();
  const [isAsking, setIsAsking] = useState(false);
  const remove = (): void => {
    setIsAsking(false);
    void store.remove(comment);
  };
  return (
    <span class={styles.own}>
      <Button
        {...{ variant: "plain", size: "sm", isIcon: true, icon: "pencil" }}
        label="Editar el comentario"
        tip="Editar"
        onClick={() => (store.correcting.value = comment)}
      />
      <Button
        {...{ variant: "plain", size: "sm", isIcon: true, icon: "trash-2" }}
        label="Borrar el comentario"
        tip="Borrar"
        data-danger
        onClick={() => setIsAsking(true)}
      />
      {isAsking && (
        <ConfirmDialog
          title="¿Borrar el comentario?"
          icon="trash-2"
          confirmLabel="Borrar"
          onClose={() => setIsAsking(false)}
          onConfirm={remove}
        >
          No se puede recuperar.
        </ConfirmDialog>
      )}
    </span>
  );
};

const Comment = ({ comment }: { comment: ReportComment }): JSX.Element => (
  <li class={styles.comment}>
    <div class={styles.head}>
      <div class={text.grow}>
        <ForeignText class={styles.who}>{comment.who}</ForeignText>{" "}
        <span class={`${text.quieter} ${styles.when}`}>
          {comment.isEdited ? `${comment.when} · editado` : comment.when}
        </span>
      </div>
      {comment.isMine && <OwnButtons comment={comment} />}
    </div>
    <ForeignText class={styles.said}>{comment.text}</ForeignText>
  </li>
);

// The box stays as it is until what was written is saved.
const Write = ({ report }: { report: Report }): JSX.Element => {
  const store = useFeedback();
  const [isBusy, setIsBusy] = useState(false);
  const draft = store.drafts.value[report.id] ?? "";
  const send = (): void => {
    setIsBusy(true);
    void store.comment(report, draft).then(() => setIsBusy(false));
  };
  return (
    <FormCheck
      key={report.comments.length}
      problems={draft.trim() ? [] : [{ id: "report-comment", name: "el comentario" }]}
    >
      <div class={styles.write}>
        <Field label="Escribí un comentario" for="report-comment">
          <Input
            id="report-comment"
            rows={2}
            maxLength={textLimits.reportComment}
            value={draft}
            onInput={(written) => store.write(report.id, written)}
          />
        </Field>
        <FormButton isLineless isBusy={isBusy} data-shortcut={undefined} onSave={send}>
          Comentar
        </FormButton>
      </div>
    </FormCheck>
  );
};

// The conversation under a report, oldest first, and a box to add to it. RF-EM-08: with something new, the report comes as it is
// now, and is no longer new.
export const Comments = ({ report }: { report: Report }): JSX.Element => {
  const store = useFeedback();
  useEffect(() => {
    if (report.hasNews) void store.see(report);
  }, [report.id, report.hasNews]);
  return (
    <section class={styles.comments}>
      {report.comments.length > 0 && (
        <>
          <h3 class={styles.title}>Comentarios</h3>
          <ul class={styles.list}>
            {report.comments.map((comment) => (
              <Comment key={comment.id} comment={comment} />
            ))}
          </ul>
        </>
      )}
      <Write report={report} />
    </section>
  );
};
