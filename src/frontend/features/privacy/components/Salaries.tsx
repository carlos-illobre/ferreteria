// RF-RS-52 RF-US-13: what Recibos de sueldo keeps of whoever works in the shop, what for, who sees it and for how long. Only what is built: the
// mail is not here yet.
import type { JSX } from "preact";
import { isPayrollOpen } from "@shared/roles/isPayrollOpen";
import { PrivacyPart } from "./PrivacyPart";

export const Salaries = (): JSX.Element | null =>
  isPayrollOpen() ? (
    <PrivacyPart title="Recibos de sueldo">
      <p>
        Si tu recibo de sueldo se hace en Ferrebress, guardamos tu nombre, tu CUIL, tu legajo, tu fecha de
        ingreso, tu categoría, tus horas, tu obra social, tu correo si lo diste, lo que cobrás con sus
        descuentos y lo que pasó en cada mes (por ejemplo, faltas y horas extra). Sirven para hacer tus
        recibos, dártelos y guardarlos.
      </p>
      <p>
        Los ven solo las personas que elige el responsable del negocio, por ejemplo el contador. También van
        en las copias de seguridad.
      </p>
      <p>
        Los recibos emitidos se guardan por lo menos 10 años, por las obligaciones de conservación de
        registros: antes no se borran, aunque pidas que borremos tus datos.
      </p>
    </PrivacyPart>
  ) : null;
