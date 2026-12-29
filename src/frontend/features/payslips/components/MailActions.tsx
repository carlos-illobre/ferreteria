// CU-26 RF-RS-36 RF-RS-40 RF-RS-41 RF-CR-08 RF-CR-13: every time a receipt was sent and how it ended, and «Mandar por correo» for whoever may; without a mailbox or an address, what to do instead.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import type { MailState, ShownMail } from "@modules/mailer/shared/types";
import { type IconName, LinkButton, Notice } from "@modules/ui-kit/client/ui/index";
import type { NoticeProps } from "@modules/ui-kit/client/ui/Notice/Notice";
import type { ReceiptMail } from "@shared/payslips/types";
import type { OpenReceipt } from "../createReceipt";
import { mailText } from "../mailTexts";
import { DecisionButton } from "./DecisionButton";
import { MailDialog, SentMailDialog } from "./MailDialog";

interface MailsProps {
  open: OpenReceipt;
  mail: ReceiptMail;
}

const looks: Record<MailState, { tone: NonNullable<NoticeProps["tone"]>; icon: IconName }> = {
  sent: { tone: "success", icon: "circle-check" },
  sending: { tone: "info", icon: "clock" },
  failed: { tone: "error", icon: "circle-x" },
  unknown: { tone: "urgent", icon: "circle-help" },
  notSent: { tone: "neutral", icon: "mail" },
};

const Sent = ({ open, mail, sent }: MailsProps & { sent: ShownMail }): JSX.Element => {
  const [isShown, setShown] = useState(false);
  const show = sent.state === "notSent" && (
    <LinkButton onClick={() => setShown(true)}>Ver cómo salía</LinkButton>
  );
  return (
    <>
      <Notice {...looks[sent.state]} isInline action={show}>
        {mailText(sent)}
      </Notice>
      {isShown && (
        <SentMailDialog
          {...{ name: open.receipt.value.employeeName, to: sent.to, mail }}
          onClose={() => setShown(false)}
        />
      )}
    </>
  );
};

export const SentMails = ({ open, mail }: MailsProps): JSX.Element => (
  <>
    {mail.sent.map((sent) => (
      <Sent key={sent.id} {...{ open, mail, sent }} />
    ))}
  </>
);

const isUndone = ({ sent: [last] }: ReceiptMail): boolean =>
  last?.state === "failed" || last?.state === "unknown";

// RF-RS-41 RF-CR-13: without them everything else goes on.
const Lacking = ({ mail }: Pick<MailsProps, "mail">): JSX.Element => (
  <Notice isInline icon="mail">
    {mail.isReady ? "No tiene un correo cargado." : "El correo no está conectado."} Imprimilo o descargalo.
  </Notice>
);

const Send = ({ open, mail, to }: MailsProps & { to: string }): JSX.Element => {
  const [isAsking, setAsking] = useState(false);
  return (
    <>
      <DecisionButton
        {...{ open, variant: "primary", size: "lg", icon: "mail", isBlock: true }}
        onClick={() => setAsking(true)}
      >
        {isUndone(mail) ? "Mandar otra vez" : "Mandar por correo"}
      </DecisionButton>
      {isAsking && (
        <MailDialog
          {...{ open, mail, to, name: open.receipt.value.employeeName }}
          onClose={() => setAsking(false)}
        />
      )}
    </>
  );
};

export const SendAction = ({ open, mail }: MailsProps): JSX.Element | null => {
  if (!canDo("payroll.issue")) return null;
  const { to, isReady } = mail;
  return isReady && to !== null ? <Send {...{ open, mail, to }} /> : <Lacking mail={mail} />;
};
