// RF-RS-68 RF-RS-70 RF-RS-72 ADR-0063: the link of a mail: one button, the fingerprint and the receipt. Opening the page asks the server for nothing: a mail program that looks at the link neither opens
// the receipt nor counts as opened.
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/Button/Button";
import { Notice } from "@modules/ui-kit/client/ui/Notice/Notice";
import { getReceipt } from "../api";
import { OpenedSheet } from "./OpenedSheet";
import { PageMessage } from "./PageMessage";
import { usePageStep } from "./usePageStep";

export const OpenReceipt = ({ token }: { token: string }): JSX.Element => {
  const opening = usePageStep("open", () => getReceipt(token));
  if (opening.result) return <OpenedSheet receipt={opening.result} />;
  return (
    <PageMessage title="Recibo de sueldo">
      <p>Para verlo, poné la huella en el celular que vinculaste en el local.</p>
      {opening.failure !== null && (
        <Notice tone="urgent" icon="circle-help">
          {opening.failure}
        </Notice>
      )}
      <Button
        {...{ variant: "primary", size: "lg", icon: "fingerprint", isBlock: true }}
        isBusy={opening.isBusy}
        onClick={opening.run}
      >
        Ver mi recibo
      </Button>
      <p>¿Estás en una computadora? Abrí el correo desde tu celular.</p>
    </PageMessage>
  );
};
