// RF-RS-52 RF-US-13: what Recibos de sueldo keeps of whoever works in the shop, what for, who sees it and for how long. And how one
// travels when it is sent by mail (RF-CR-14).
import type { JSX } from "preact";
import { isPayrollOpen } from "@shared/roles/isPayrollOpen";
import { PrivacyPart } from "./PrivacyPart";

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
      <p>
        Si te lo mandamos por correo, sale desde el Gmail del negocio y lo transporta Google. El archivo se
        abre con tu número de DNI: frena a quien lo recibe por error, no a alguien decidido a abrirlo.
        Guardamos a qué correo se mandó, cuándo y si salió. El correo queda también en «Enviados» de ese
        Gmail: quien entra a esa casilla puede abrir tu recibo.
      </p>
      <p>
        Los recibos emitidos se guardan por lo menos 10 años, por las obligaciones de conservación de
        registros, y tus datos quedan mientras estén tus recibos, aunque pidas que los borremos.
      </p>
    </PrivacyPart>
  ) : null;
