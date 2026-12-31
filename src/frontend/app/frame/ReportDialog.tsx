// CU-17 RF-EM-01 RF-EM-02 RF-EM-04
import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { windowsApart } from "@domain/WindowsApart/windowsApart";
import { sentReports } from "@domain/ReportShot/sentReports";
import { reportSend } from "@features/feedback/reportSend";
import type { ReportDraft } from "@features/feedback/reportDraft";
import {
  Field,
  FormDialog,
  Icon,
  Input,
  Notice,
  Segmented,
  showFailure,
  showToast,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import type { Report, ReportKind } from "@shared/feedback/types";
import type { OpenShot } from "./MarkShot";
import { routePath } from "../routePath";
import { ReportShots } from "./ReportShots";
import { type ReportShotsState, useReportShots } from "./useReportShots";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./ReportDialog.module.css";

export interface ReportDialogProps {
  from: string;
  // The screen as it was when the button was touched (ADR-0038); null if it could not be drawn.
  screenShot: Blob | null;
  // RF-RS-45: the screen shows salaries, so its capture was not taken.
  hasSalaries: boolean;
  onClose: () => void;
}

const kinds = [
  { value: "error" as const, label: "Un error", icon: "bug" as const },
  { value: "idea" as const, label: "Una mejora", icon: "lightbulb" as const },
];

const asked = { error: "Qué pasó", idea: "Qué te gustaría" };

const sentText = {
  error: "Se mandó el error. Gracias por avisar",
  idea: "Se mandó la mejora. Gracias por la idea",
};

// The spinner while it goes; then the thanks, and an open Sugerencias shows it (sentReports). If it could not
// go (RF-GE-02), the dialog stays as it was and the notice offers to send it again.
const useSend = (draft: ReportDraft, onClose: () => void): [boolean, () => void] => {
  const [isSending, setIsSending] = useState(false);
  const trySend = async (once: () => Promise<Report>): Promise<boolean> => {
    const sent = await once().catch(() => null);
    if (!sent) return false;
    reportSend.done();
    onClose();
    sentReports.value = [sent, ...sentReports.value];
    return true;
  };
  const send = async (): Promise<void> => {
    setIsSending(true);
    const once = reportSend.of(draft);
    const isSent = await trySend(once);
    setIsSending(false);
    if (isSent) showToast({ text: sentText[draft.kind], isOk: true });
    else
      showFailure({
        text: "No se pudo mandar el reporte",
        retriedText: sentText[draft.kind],
        isClosable: true,
        onRetry: () => trySend(once),
      });
  };
  return [isSending, () => void send()];
};

const MessageField = (props: {
  kind: ReportKind;
  message: string;
  onInput: (text: string) => void;
}): JSX.Element => (
  <Field label={asked[props.kind]} for="report-message">
    <Input
      id="report-message"
      rows={4}
      isRoomy
      maxLength={textLimits.report}
      value={props.message}
      placeholder="Contalo como se lo contarías a alguien del negocio"
      onInput={props.onInput}
    />
  </Field>
);

// Fetched when a capture is opened: few reports are drawn on.
const MarkShot = windowsApart.of(
  () => import("./MarkShot"),
  (file) => file.MarkShot,
);

// The captures, and the one opened big to mark it, over the report. Drawn again when the report changes to the phone's form or back: it is
// always the last window, and its drawing goes on.
const useShotsField = (shots: ReportShotsState, isPhone: boolean): [JSX.Element, JSX.Element | null] => {
  const [open, setOpen] = useState<OpenShot | null>(null);
  const field = (
    <Field label="Capturas">
      <ReportShots
        shots={shots.shots}
        onAdd={shots.add}
        onRemove={shots.remove}
        onOpen={(shot, cameFrom) => setOpen({ shot, cameFrom, drawing: signal(shot.drawing) })}
      />
      {shots.shots.length > 0 && <p class={styles.hint}>Tocá una captura para agrandarla y marcarla.</p>}
    </Field>
  );
  const close = (): void => setOpen(null);
  const big = open && <MarkShot key={String(isPhone)} {...open} onMarked={shots.mark} onClose={close} />;
  return [field, big];
};

// The screen the report comes from, as a path of the app («/sell»), without the folder the app is served from.
const useFromPath = (): string => useLocation().path.slice(routePath("").length) || "/";

// RF-EM-01, RF-EM-02: report an error or an improvement from any screen, with its capture.
export const ReportDialog = ({ from, screenShot, hasSalaries, onClose }: ReportDialogProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const fromPath = useFromPath();
  const [kind, setKind] = useState<ReportKind>("error");
  const [message, setMessage] = useState("");
  const shots = useReportShots(screenShot && { name: from, image: screenShot }, isPhone);
  const draft = { kind, message: message.trim(), from, fromPath, shots: shots.shots };
  const [isSending, send] = useSend(draft, onClose);
  const [shotsField, bigShot] = useShotsField(shots, isPhone);
  return (
    <>
      <FormDialog
        title={isPhone ? "Reportar" : "Reportar un error o una mejora"}
        icon="message-square-text"
        saveText="Mandar"
        saveLook={{ variant: "primary", icon: "send", isBusy: isSending }}
        problems={draft.message ? [] : [{ id: "report-message", name: `«${asked[kind]}»` }]}
        onSave={send}
        onClose={onClose}
      >
        <div class={styles.form}>
          <Segmented options={kinds} value={kind} label="Qué es" isBlock onChange={setKind} />
          <MessageField kind={kind} message={message} onInput={setMessage} />
          {hasSalaries && (
            <Notice isInline icon="eye-off">
              Esta pantalla muestra sueldos: su captura no se suma sola. Contalo con palabras, sin importes.
            </Notice>
          )}
          {shotsField}
          <p class={styles.from}>
            <Icon name="map-pin" size="s" />
            Desde «{from}». Se guarda quién lo manda y cuándo.
          </p>
        </div>
      </FormDialog>
      {bigShot}
    </>
  );
};
