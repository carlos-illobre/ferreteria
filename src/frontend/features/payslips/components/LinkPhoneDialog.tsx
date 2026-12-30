// RF-RS-67 ADR-0063: «Vincular su celular»: with the employee in front, the QR their phone reads, once, and what the phone does with it. Whose phone it will be is on both screens before they accept.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { QrCode } from "@domain/QrCode/QrCode";
import type { QrDrawing } from "@domain/QrCode/qrDrawing";
import { Button, Notice, Overlay, Stack } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { plainName } from "../plainName";
import { endPhoneQr, listenPhone, newPhoneQr, type PhoneStep } from "../api";
import { savePayroll } from "../savePayroll";
import styles from "../Payslips.module.css";

export interface LinkPhoneProps {
  // The employee's.
  id: string;
  name: string;
  // On the way out, once it was linked.
  onLinked: () => void;
  onClose: () => void;
}

interface Shown {
  qr: QrDrawing | null;
  step: PhoneStep | null;
}

const usePhoneQr = (id: string): Shown & { renew: () => void } => {
  const [shown, setShown] = useState<Shown>({ qr: null, step: null });
  const renew = (): void => {
    const ask = async (): Promise<void> => setShown({ qr: await newPhoneQr(id), step: null });
    void savePayroll(ask, {
      ...{ failed: "No se pudo mostrar el código", saved: null, retried: "Código nuevo" },
      reload: () => undefined,
    });
  };
  useEffect(() => {
    renew();
    return () => endPhoneQr(id);
  }, [id]);
  useEffect(() => listenPhone(id, (step) => setShown((now) => ({ ...now, step }))), [id]);
  return { ...shown, renew };
};

const Linked = ({ name }: { name: string }): JSX.Element => (
  <Notice tone="success" icon="circle-check">
    {`Quedó vinculado el celular de ${name}. Ya se le puede mandar el recibo por correo.`}
  </Notice>
);

const Code = ({ name, qr, step, renew }: Shown & { name: string; renew: () => void }): JSX.Element => (
  <>
    <p class={text.body}>
      {`Pedile a ${name} que lo escanee con la cámara de su celular. Hacelo con la persona adelante.`}
    </p>
    <div class={styles.qrBox}>
      {qr && (
        <QrCode
          {...{ ...qr, label: "Código para vincular el celular", isRenewing: false, onRead: null }}
          isRead={step === "read"}
        />
      )}
    </div>
    <Notice isInline icon="info">
      {step === "read"
        ? `Fijate que en el celular diga ${name} antes de que ponga la huella.`
        : "El código sirve una sola vez, por 2 minutos y con esta ventana abierta."}
    </Notice>
    <Button icon="refresh-cw" isBlock onClick={renew}>
      Mostrar otro código
    </Button>
  </>
);

export const LinkPhoneDialog = (props: LinkPhoneProps): JSX.Element => {
  const name = plainName(props.name);
  const { qr, step, renew } = usePhoneQr(props.id);
  const close = (): void => {
    props.onClose();
    if (step === "linked") props.onLinked();
  };
  return (
    <Overlay title="Vincular su celular" subtitle={name} icon="smartphone" onClose={close}>
      <Stack isOneColumn>
        {step === "linked" ? <Linked name={name} /> : <Code {...{ name, qr, step, renew }} />}
      </Stack>
    </Overlay>
  );
};
