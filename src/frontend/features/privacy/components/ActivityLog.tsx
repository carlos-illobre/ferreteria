// RF-US-13 RF-AU-14 CU-21 ADR-0050 §8: what the activity log keeps, CU-21's approved text word for word. Only what is
// built: every action is recorded, with who, when, where and why; customers' and suppliers' personal data never; kept
// the years chosen in Administración and then deleted by the daily task (H10); and in the yearly copy, ten years more
// (RF-AU-17, S4 UI-19).
import type { JSX } from "preact";
import { PrivacyPart } from "./PrivacyPart";

export const ActivityLog = (): JSX.Element => (
  <PrivacyPart title="Registro de actividad">
    <p>
      Guardamos lo que hace cada persona que usa la aplicación: qué hizo, cuándo, desde qué dispositivo y
      dirección IP, y con qué permiso. Sirve para saber quién hizo cada cambio y para detectar usos indebidos.
      Solo lo ve quien administra el sistema. Se guarda hasta 10 años (lo que se elija en Administración) y
      después se borra solo. También va en las copias de seguridad: la copia de cada año se guarda 10 años,
      así que ahí puede quedar hasta 10 años más.
    </p>
    <ul>
      <li>
        <b>Si sos cliente o proveedor del local,</b> el registro no guarda tus datos personales: solo dice que
        alguien cambió, por ejemplo, tu CUIT, no cuál era ni cuál es. Si pedís que borremos tus datos, en el
        registro no queda nada tuyo para borrar.
      </li>
      <li>
        <b>Si trabajás en el local,</b> lo que hiciste en la aplicación, con tu nombre, tu correo y la
        dirección IP, se conserva en este registro hasta que vence, aunque pidas que borremos tus datos,
        porque protege derechos de otras personas (Ley 25.326, art. 16, inc. 5).
      </li>
    </ul>
  </PrivacyPart>
);
