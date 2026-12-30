// RF-RS-67 ADR-0063: the phone that read the counter's QR: whose it will be and what for, in plain words, before the fingerprint. The code serves once: what fails starts again at the counter.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button } from "@modules/ui-kit/client/ui/Button/Button";
import { Notice } from "@modules/ui-kit/client/ui/Notice/Notice";
import type { PhoneAsk } from "@shared/payslips/types";
import { readCode, savePhone } from "../api";
import { PageMessage } from "./PageMessage";
import { usePageStep } from "./usePageStep";

const title = "Vincular tu celular";

const WhatFor = ({ ask }: { ask: PhoneAsk }): JSX.Element => (
  <>
    <p>
      Hola, <b>{ask.employee}</b>.
    </p>
    <p>
      Con este celular vas a poder ver los recibos de sueldo que te manda <b>{ask.business}</b> por correo.
    </p>
    <p>
      Te va a pedir la huella, la cara o la clave con la que lo desbloqueás. Eso no sale de tu celular y nadie
      lo ve: acá queda solo una llave, que sirve nada más que para tus recibos.
    </p>
    <p>
      <b>¿No sos {ask.employee}?</b> No sigas y avisá en el local.
    </p>
  </>
);

const Accept = ({ ask }: { ask: PhoneAsk }): JSX.Element => {
  const saving = usePageStep("link", async () => {
    await savePhone(ask);
    return true;
  });
  if (saving.result)
    return (
      <PageMessage title="Listo">
        <Notice tone="success" icon="circle-check">
          Este celular quedó vinculado.
        </Notice>
        <p>Cuando te llegue un recibo por correo, abrilo desde acá y poné la huella.</p>
      </PageMessage>
    );
  if (saving.failure !== null) return <PageMessage title={title}>{saving.failure}</PageMessage>;
  return (
    <PageMessage title={title}>
      <WhatFor ask={ask} />
      <Button
        variant="primary"
        size="lg"
        icon="fingerprint"
        isBlock
        isBusy={saving.isBusy}
        onClick={saving.run}
      >
        Vincular este celular
      </Button>
    </PageMessage>
  );
};

export const LinkPhone = ({ code }: { code: string }): JSX.Element => {
  const reading = usePageStep("read", () => readCode(code));
  useEffect(reading.run, []);
  if (reading.result) return <Accept ask={reading.result} />;
  return <PageMessage title={title}>{reading.failure ?? "Un momento…"}</PageMessage>;
};
