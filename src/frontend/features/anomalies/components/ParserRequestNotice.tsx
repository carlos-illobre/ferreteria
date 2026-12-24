// CU-03 RF-AN-02 RF-LP-02 RF-LP-04
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { ParserRequest } from "@shared/lists/types";
import styles from "./AnomalyDetail.module.css";

// How the asked parser goes; it swaps in when it changes (asked, not recognised, imported).
export const ParserRequestNotice = ({
  request,
  note,
}: {
  request?: ParserRequest;
  note: string;
}): JSX.Element => {
  if (!request)
    return (
      <Notice tone="info" icon="bot">
        {note}
      </Notice>
    );
  if (request.state === "waiting")
    return (
      <Notice key="waiting" tone="urgent" icon="hourglass" class={styles.swap}>
        <b>Lector pedido el {request.on}.</b> Cuando esté listo, la planilla se importa sola y esta anomalía
        se cierra.
      </Notice>
    );
  if (request.state === "notRecognized")
    return (
      <Notice key="notRecognized" tone="error" icon="circle-x" class={styles.swap}>
        <b>El lector nuevo no la reconoce.</b> Se pidió el {request.on}. Podés pedirlo otra vez o descartar la
        planilla.
      </Notice>
    );
  return (
    <Notice key="imported" tone="success" icon="circle-check">
      <b>El lector nuevo la importó</b> el {request.on}: la lista está en Planillas.
    </Notice>
  );
};
