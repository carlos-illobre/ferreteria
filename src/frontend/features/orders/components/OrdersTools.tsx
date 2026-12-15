// CU-12 RF-CO-06
import type { JSX } from "preact";
import { Help } from "@lib/ui/index";
import { useOrders } from "../useOrders";
import { OrdersFilterPills } from "./OrdersFilterPills";
import styles from "./OrdersDesktop.module.css";
import pills from "./ordersPills.module.css";

// The filters, and a «?» that says what each state means (docs/ux/maqueta orders.html #help-states).
export const OrdersTools = (): JSX.Element => (
  <div class={styles.tools}>
    <OrdersFilterPills class={pills.pills} />
    <Help title="Los estados de un pedido" width={360}>
      <ul>
        <li>
          <b>Borrador</b>: se está armando, el proveedor todavía no lo tiene.
        </li>
        <li>
          <b>Enviado</b>: ya se le mandó al proveedor; esperamos la mercadería.
        </li>
        <li>
          <b>Recibido parcial</b>: llegó una parte.
        </li>
        <li>
          <b>Recibido</b>: llegó todo.
        </li>
        <li>
          <b>Cancelado</b>: ya no se espera; queda en el filtro «Cancelados».
        </li>
      </ul>
      <p>
        Un pedido está <b>atrasado</b> cuando pasaron {useOrders().settings.lateDays} días de la fecha
        esperada y todavía no llegó. Esos días se cambian en Administración.
      </p>
    </Help>
  </div>
);
