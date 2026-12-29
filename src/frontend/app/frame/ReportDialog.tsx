// CU-17 RF-EM-01 RF-EM-02
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { sentReports } from "@domain/ReportShot/sentReports";
import { reportSend } from "@features/feedback/reportSend";
import type { ReportDraft } from "@features/feedback/reportDraft";
import {
  Button,
  Field,
  Icon,
  Input,
  Notice,
  Overlay,
  Segmented,
  showFailure,
  showToast,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import type { Report, ReportKind } from "@shared/feedback/types";
import { routePath } from "../routePath";
import { ReportShots } from "./ReportShots";
import { useReportShots } from "./useReportShots";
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

const Actions = (props: {
  canSend: boolean;
  isSending: boolean;
  onSend: () => void;
  onCancel: () => void;
}): JSX.Element => (
  <>
    <Button variant="plain" onClick={props.onCancel}>
      Cancelar
    </Button>
    <Button
      data-shortcut="window.main"
      variant="primary"
      isDisabled={!props.canSend}
      isBusy={props.isSending}
      onClick={props.onSend}
    >
      <Icon name="send" size="s" />
      Mandar
    </Button>
  </>
);

const MessageField = (props: {
  kind: ReportKind;
  message: string;
  onInput: (text: string) => void;
}): JSX.Element => (
  <Field label={props.kind === "error" ? "Qué pasó" : "Qué te gustaría"} for="report-message">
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
  const foot = (
    <Actions canSend={Boolean(draft.message)} isSending={isSending} onSend={send} onCancel={onClose} />
  );
  return (
    <Overlay
      title={isPhone ? "Reportar" : "Reportar un error o una mejora"}
      icon="message-square-text"
      foot={foot}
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
        <Field label="Capturas">
          <ReportShots shots={shots.shots} onAdd={shots.add} onRemove={shots.remove} />
        </Field>
        <p class={styles.from}>
          <Icon name="map-pin" size="s" />
          Desde «{from}». Se guarda quién lo manda y cuándo.
        </p>
      </div>
    </Overlay>
  );
};
