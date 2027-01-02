// CU-17 RF-EM-06 RF-GE-13 RF-GE-14
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { DiscardDialog } from "@domain/DiscardButton/DiscardDialog";
import { useReportShots } from "@domain/ReportShot/useReportShots";
import { useShotsField } from "@domain/ReportShot/useShotsField";
import { useUnsaved } from "@lib/router/useUnsaved";
import { ForeignText, FormDialog, Notice, useViewport } from "@modules/ui-kit/client/ui/index";
import type { Report, ReportCapture } from "@shared/feedback/types";
import type { ReportChange } from "../reportChange";
import { reportLooks } from "../reportLooks";
import { useFeedback } from "../useFeedback";
import { ReportFields } from "./ReportFields";
import styles from "./EditReport.module.css";

interface Written {
  change: ReportChange;
  hasChanges: boolean;
  fields: JSX.Element;
  // A capture big, over the window.
  over: JSX.Element | null;
}

// Only what the person touched is theirs: the rest follows the report, also when somebody else edits it meanwhile, so
// saving afterwards takes nothing of the other away unseen.
const useWritten = (report: Report): Written => {
  const isPhone = useViewport().isPhone.value;
  const [own, setOwn] = useState<Partial<Pick<Report, "kind" | "message">>>({});
  const [removed, setRemoved] = useState<readonly ReportCapture["url"][]>([]);
  const shots = useReportShots(null, isPhone);
  const { kind, message } = { ...report, ...own };
  const kept = report.shots.filter(({ url }) => !removed.includes(url));
  const [shotsField, over] = useShotsField({
    shots,
    isPhone,
    kept: { shots: kept, onRemove: ({ url }) => setRemoved((before) => [...before, url]) },
  });
  const said = message.trim();
  const isSame = [
    kind === report.kind,
    said === report.message,
    kept.length === report.shots.length,
    !shots.shots.length,
  ].every(Boolean);
  const { id: reportId, version } = report;
  return {
    change: { reportId, version, kind, message: said, kept, added: shots.shots },
    hasChanges: !isSame,
    fields: (
      <>
        <ReportFields
          kind={kind}
          message={message}
          onKind={(picked) => setOwn((before) => ({ ...before, kind: picked }))}
          onMessage={(written) => setOwn((before) => ({ ...before, message: written }))}
        />
        {shotsField}
      </>
    ),
    over,
  };
};

// RF-EM-06: nothing was saved: who got there first, and what the report says now.
const Late = ({ report }: { report: Report }): JSX.Element => (
  <Notice tone="urgent" icon="triangle-alert">
    {`${report.edit?.who ?? "Otra persona"} editó este reporte mientras lo cambiabas. Ahora dice: `}
    <ForeignText class={styles.now}>{report.message}</ForeignText>
    Si guardás, queda lo que ves acá.
  </Notice>
);

const Form = ({ report }: { report: Report }): JSX.Element => {
  const store = useFeedback();
  const [readVersion] = useState(report.version);
  const { change, hasChanges, fields, over } = useWritten(report);
  const [isBusy, setIsBusy] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  useUnsaved(() => hasChanges);
  const close = (): void => void (store.editing.value = null);
  const save = (): void => {
    setIsBusy(true);
    void store.edit(change).then(() => setIsBusy(false));
  };
  return (
    <>
      <FormDialog
        title="Editar el reporte"
        icon="pencil"
        saveLook={{ isBusy }}
        problems={
          change.message ? [] : [{ id: "report-message", name: `«${reportLooks[change.kind].asked}»` }]
        }
        onSave={hasChanges ? save : close}
        onClose={() => (hasChanges ? setIsAsking(true) : close())}
      >
        <div class={styles.form}>
          {report.version !== readVersion && <Late report={report} />}
          {fields}
        </div>
      </FormDialog>
      {over}
      {isAsking && <DiscardDialog onClose={() => setIsAsking(false)} onDiscard={close} />}
    </>
  );
};

// A report already sent, to change what it says and its captures; it stays open until it is saved.
export const EditReport = (): JSX.Element | null => {
  const { editing, items } = useFeedback();
  const report = items.value.find(({ id }) => id === editing.value);
  return report ? <Form key={report.id} report={report} /> : null;
};
