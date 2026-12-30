// RF-RS-52 RF-US-13: what Recibos de sueldo keeps of whoever works in the shop, what for, who sees it and for how long. And how one
// travels when it is sent by mail (RF-CR-14).
import type { JSX } from "preact";
import { isPayrollOpen } from "@shared/roles/isPayrollOpen";
import { PrivacyPart } from "./PrivacyPart";

const ByMail = (): JSX.Element => (
  <>
    <p>
      Si te lo mandamos por correo, sale desde el Gmail del negocio y lo transporta Google. El correo no lleva
      el recibo: lleva un enlace, que sirve 30 días y se abre solo con tu huella en el celular que vinculaste
      en el local. El recibo no queda en «Enviados» de ese Gmail. Guardamos a qué correo se mandó, cuándo, si
      salió y cuándo lo abriste por primera vez.
    </p>
    <p>
      De tu celular guardamos solo una llave pública y el día y la hora en que lo vinculaste. Tu huella, tu
      cara y tu clave no salen de tu celular: no las recibimos ni las vemos. Esa llave sirve nada más que para
      abrir tus recibos y no va en las copias de seguridad. Podés pedir que la borremos cuando quieras.
    </p>
  </>
);

export const Salaries = (): JSX.Element | null =>
  isPayrollOpen() ? (
    <PrivacyPart title="Recibos de sueldo">
      <p>Si tu recibo de sueldo se hace en Ferrebress, guardamos:</p>
      <ul>
        <li>
          <b>Tus datos</b>: nombre, CUIL, legajo, fecha de ingreso y, si dejaste de trabajar, la de salida, y
          tu correo si lo diste.
        </li>
        <li>
          <b>Tu trabajo</b>: categoría, horas, desde cuándo cuenta tu antigüedad, obra social, aportes al
          sindicato, sueldo acordado y si hacés tareas que se pagan aparte (cobrar, armar vidrieras o hacer
          viajes largos).
        </li>
        <li>
          <b>Cada recibo</b>: lo que cobrás y sus descuentos, lo que pasó en el mes (por ejemplo, faltas y
          horas extra), el día que se pagó, el día que lo firmaste y, si se corrigió o se anuló, el motivo
          escrito.
        </li>
      </ul>
      <p>
        Sirven para hacer tus recibos, dártelos y guardarlos. Los ven solo las personas a las que el
        SuperAdministrador les dio permiso, por ejemplo el contador. También van en las copias de seguridad.
        Si alguien descarga un recibo, ese archivo queda en su dispositivo.
      </p>
      <ByMail />
      <p>
        Los recibos emitidos se guardan por lo menos 10 años, por las obligaciones de conservación de
        registros, y tus datos quedan mientras estén tus recibos, aunque pidas que los borremos.
      </p>
    </PrivacyPart>
  ) : null;
