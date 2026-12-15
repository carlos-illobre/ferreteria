import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { addSentReport } from "@domain/ReportShot/addSentReport";
import type { SentReport } from "@domain/ReportShot/sentReports";
import { Button, Field, Icon, Input, Overlay, Segmented, showToast, useViewport } from "@lib/ui/index";
import { session } from "../session";
import { ReportShots } from "./ReportShots";
import styles from "./ReportDialog.module.css";

export interface ReportDialogProps {
  from: string;
  onClose: () => void;
}

type Kind = SentReport["kind"];
type Draft = Omit<SentReport, "id" | "at" | "who">;

const kinds = [
  { value: "error" as const, label: "Un error", icon: "bug" as const },
  { value: "idea" as const, label: "Una mejora", icon: "lightbulb" as const },
];

const sentText = {
  error: "Se mandó el error. Gracias por avisar",
  idea: "Se mandó la mejora. Gracias por la idea",
};

// Mock sending: the spinner for a moment, then the thanks; open screens see it in sentReports.
const useSend = (draft: Draft, onClose: () => void): [boolean, () => void] => {
  const [isSending, setIsSending] = useState(false);
  const send = (): void => {
    setIsSending(true);
    setTimeout(() => {
      onClose();
      addSentReport({ ...draft, who: session.user.email });
      showToast({ text: sentText[draft.kind], isOk: true });
    }, 600);
  };
  return [isSending, send];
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
    <Button variant="primary" isDisabled={!props.canSend} isBusy={props.isSending} onClick={props.onSend}>
      <Icon name="send" size="s" />
      Mandar
    </Button>
  </>
);

// RF-EM-01, RF-EM-02: report an error or an improvement from any screen, with its capture.
export const ReportDialog = ({ from, onClose }: ReportDialogProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const [kind, setKind] = useState<Kind>("error");
  const [message, setMessage] = useState("");
  const [shots, setShots] = useState([from]);
  const [isSending, send] = useSend({ kind, message: message.trim(), from, shots }, onClose);
  const foot = (
    <Actions canSend={Boolean(message.trim())} isSending={isSending} onSend={send} onCancel={onClose} />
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
        <Field label={kind === "error" ? "Qué pasó" : "Qué te gustaría"} for="report-message">
          <Input
            id="report-message"
            rows={4}
            isRoomy
            value={message}
            placeholder="Contalo como se lo contarías a alguien del negocio"
            onInput={setMessage}
          />
        </Field>
        <Field label="Capturas">
          <ReportShots shots={shots} isPhone={isPhone} onChange={setShots} />
        </Field>
        <p class={styles.from}>
          <Icon name="map-pin" size="s" />
          Desde «{from}». Se guarda quién lo manda y cuándo.
        </p>
      </div>
    </Overlay>
  );
};
