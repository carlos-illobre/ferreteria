// RF-US-13, RNF-01, RF-CF-32, RF-CF-33: what Privacidad says of the copies: the one before each update, what a recovery leaves and the ones in
// Google Drive, for how long.
import type { JSX } from "preact";

export const Copies = (): JSX.Element => (
  <>
    <li>Antes de cada actualización se guarda una copia en el mismo servidor.</li>
    <li>
      Si se recupera una copia, lo que había antes queda guardado en el mismo servidor, con sus fotos y
      documentos, hasta que quien administra el sistema lo borra.
    </li>
    <li>
      El sistema guarda copias de seguridad de su base de datos (clientes, ventas, precios y demás datos del
      negocio y, si el negocio lo elige, también las fotos, los documentos leídos, las planillas y las
      capturas de Sugerencias) en el Google Drive del negocio. Las copias se guardan un tiempo y después se
      borran solas; una por año se guarda 10 años, por las obligaciones de conservación de registros. Si pedís
      que se borren tus datos, se borran del sistema; en las copias de seguridad pueden quedar hasta que esas
      copias venzan.
    </li>
  </>
);
