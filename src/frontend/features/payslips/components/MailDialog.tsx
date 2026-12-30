// CU-26 RF-RS-38 RF-RS-46 RF-CR-12: «Mandar por correo»: to whom and what they will read, before it goes; and, where nothing is sent for real, how it would have gone.
import type { JSX } from "preact";
import { Facts, Notice, Overlay, Stack } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { ReceiptMail } from "@shared/payslips/types";
import { mailReceipt } from "../api";
import type { OpenReceipt } from "../createReceipt";
import { plainName } from "@shared/payslips/plainName";
import { SaveDialog } from "./SaveDialog";
import styles from "../Payslips.module.css";

interface MailProps {
  name: string;
  to: string;
  mail: ReceiptMail;
}

const MailFacts = ({ name, to, mail }: MailProps): JSX.Element => (
  <>
    <Facts
      rows={[
        ["Para", plainName(name)],
        ["Correo", to],
        ["Asunto", mail.subject],
      ]}
    />
    <span class={text.row}>Lo que va a leer</span>
    <p class={`${text.body} ${styles.letter}`}>{mail.text}</p>
  </>
);

export const SentMailDialog = ({ onClose, ...shown }: MailProps & { onClose: () => void }): JSX.Element => (
  <Overlay title="Cómo salía" icon="mail" onClose={onClose}>
    <Stack isOneColumn>
      <Notice isInline icon="info">
        Es una instalación de prueba: no se mandó nada.
      </Notice>
      <MailFacts {...shown} />
    </Stack>
  </Overlay>
);

export const MailDialog = ({
  open,
  onClose,
  ...shown
}: MailProps & { open: OpenReceipt; onClose: () => void }): JSX.Element => {
  const { to } = shown;
  const send = (): void =>
    void open.decide((ref, key) => mailReceipt({ ...ref, to }, key), {
      // How it ended is on the receipt: asked for is not sent.
      ...{
        failed: "No se pudo pedir el envío",
        saved: null,
        retried: "Pedido. Fijate en el recibo cómo terminó.",
      },
    });
  return (
    <SaveDialog
      {...{ title: "Mandar por correo", icon: "mail", onClose, onSave: send }}
      {...{ saveText: "Mandar", saveLook: { variant: "primary", icon: "send" } }}
    >
      <MailFacts {...shown} />
      <Notice isInline icon="fingerprint">
        Se confirma con la huella.
      </Notice>
    </SaveDialog>
  );
};
