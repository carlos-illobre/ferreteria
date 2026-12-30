// CU-26 RF-RS-36 RF-RS-40 RF-RS-41 RF-CR-08 RF-CR-13: every time a receipt was sent and how it ended, and «Mandar por correo» for whoever may; without a mailbox, an address or a phone linked, what to do instead.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import type { MailState } from "@modules/mailer/shared/types";
import { type IconName, LinkButton, Notice } from "@modules/ui-kit/client/ui/index";
import type { NoticeProps } from "@modules/ui-kit/client/ui/Notice/Notice";
import type { ReceiptMail, SentReceipt } from "@shared/payslips/types";
import type { OpenReceipt } from "../createReceipt";
import { isUnopened, linkText, mailText } from "../mailTexts";
import { DecisionButton } from "./DecisionButton";
import { LinkPhoneAction } from "./LinkPhoneAction";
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

const Sent = ({ open, mail, sent }: MailsProps & { sent: SentReceipt }): JSX.Element => {
  const [isShown, setShown] = useState(false);
  const show = sent.state === "notSent" && (
    <LinkButton onClick={() => setShown(true)}>Ver cómo salía</LinkButton>
  );
  return (
    <>
      <Notice {...looks[sent.state]} isInline action={show}>
        {[mailText(sent), linkText(sent)].filter(Boolean).join(". ")}
      </Notice>
      {isUnopened(sent) && (
        <Notice isInline icon="info">
          Si no le llegó, que mire en spam y marque «No es spam».
        </Notice>
      )}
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

// RF-RS-41 RF-CR-13: without them everything else goes on.
const Lacking = ({ mail }: Pick<MailsProps, "mail">): JSX.Element => (
  <Notice isInline icon="mail">
    {mail.isReady ? "No tiene un correo cargado." : "El correo no está conectado."} Imprimilo o descargalo.
  </Notice>
);

// RF-RS-67: nobody could open it.
const NoPhone = ({ open }: Pick<MailsProps, "open">): JSX.Element => {
  const { employeeId: id, employeeName: name } = open.receipt.value;
  const read = (): void => void open.refresh();
  return (
    <Notice isInline icon="smartphone" action={<LinkPhoneAction {...{ id, name, onLinked: read }} />}>
      Primero hay que vincular su celular. Mientras tanto, imprimilo o descargalo.
    </Notice>
  );
};

const Send = ({ open, mail, to }: MailsProps & { to: string }): JSX.Element => {
  const [isAsking, setAsking] = useState(false);
  return (
    <>
      <DecisionButton
        {...{ open, variant: "primary", size: "lg", icon: "mail", isBlock: true }}
        onClick={() => setAsking(true)}
      >
        {mail.sent.length > 0 ? "Mandar otra vez" : "Mandar por correo"}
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
  const { to, isReady, hasPhone } = mail;
  if (!isReady || to === null) return <Lacking mail={mail} />;
  return hasPhone ? <Send {...{ open, mail, to }} /> : <NoPhone open={open} />;
};
