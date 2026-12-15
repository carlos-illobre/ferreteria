// CU-12 RF-CO-06
import type { JSX } from "preact";
import { Help } from "@lib/ui/index";
import { useOrders } from "../useOrders";

// What the board is and how a card moves (docs/ux/maqueta orders.html #help-board).
export const BoardHelp = (): JSX.Element => (
  <Help title="El tablero de pedidos" width={380}>
    <p>
      Cada columna es un <b>estado</b> del pedido. Para pasarlo al siguiente, <b>arrastralo</b> a otra columna
      o tocá <b>Pasar a</b> en su tarjeta. Tocar la tarjeta abre el pedido.
    </p>
    <ul>
      <li>
        <b>Para pedir</b>: productos bajo su stock mínimo, por proveedor. Al pasarlos a Borrador se suman al
        pedido de ese proveedor.
      </li>
      <li>
        <b>Borrador</b>: se está armando, el proveedor todavía no lo tiene. Al pasarlo a Enviado elegís cuándo
        llega.
      </li>
      <li>
        <b>Enviado</b>: ya se le mandó al proveedor; esperamos la mercadería.
      </li>
      <li>
        <b>Recibido parcial</b> y <b>Recibido</b>: se pasa con la foto del remito, en Recepción.
      </li>
      <li>
        <b>Cancelado</b>: ya no se espera. Se puede deshacer.
      </li>
    </ul>
    <p>
      Un pedido está <b>atrasado</b> cuando pasaron {useOrders().settings.lateDays} días de la fecha esperada
      y todavía no llegó. Esos días se cambian en Administración.
    </p>
  </Help>
);
