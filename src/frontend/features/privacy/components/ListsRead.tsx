// RF-US-13 RNF-22 RF-LP-02 ADR-0067 §9: what Privacidad says of the suppliers' lists: that a part of one may go to an AI to learn how to read it, and what
// of it does not.
import type { JSX } from "preact";

export const ListsRead = (): JSX.Element => (
  <li>
    Si el negocio cargó una clave para leer planillas, cuando la lista de un proveedor viene con un formato
    nuevo se le manda una parte a la inteligencia artificial de Anthropic o de Google, para que aprenda a
    leerla: algunas filas con sus productos y precios, los títulos y lo que contestaron las personas del local
    sobre esa lista. Los teléfonos, correos, páginas web, CUIT, direcciones y nombres de personas que se
    reconocen se cambian antes por datos inventados, y de las columnas que no hacen falta para leerla va el
    título con letras sin sentido. No se mandan datos de clientes, de quienes usan el sistema, de ventas ni de
    stock.
  </li>
);
