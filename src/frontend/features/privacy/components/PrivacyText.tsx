// RF-US-13 RF-CF-15 RF-AU-14
// The text of Privacidad: only what the app really does (ADR-0031, ADR-0034 §7, ADR-0048 §19, RNF-01, RNF-22), in
// plain words. The backups' paragraph is CU-20's approved text, the activity log's CU-21's (ActivityLog), and what
// goes with an account taken away and what stays in the browser after «Salir», RF-US-13's, word for word.
// A change to what the app keeps or shares changes this text and its date.
import type { JSX } from "preact";
import { isPayrollOpen } from "@shared/roles/isPayrollOpen";
import type { PrivacyContact } from "@shared/privacy/types";
import { ActivityLog } from "./ActivityLog";
import { PhotosRead } from "./PhotosRead";
import { PrivacyPart } from "./PrivacyPart";
import { Salaries } from "./Salaries";
import styles from "./PrivacyText.module.css";

// The day of the text's last change: no history, only this date.
const updated = "2 de enero de 2027";

export interface PrivacyTextProps {
  // What the server says; null: it did not answer; undefined: still asking.
  contact: PrivacyContact | null | undefined;
}

// The email to ask for one's data; with none, the page says to ask at the shop.
const Contact = ({ contact }: PrivacyTextProps): JSX.Element | null => {
  if (contact === undefined) return null;
  const email = contact?.email;
  if (!email)
    return <p>Para ver o borrar tus datos, o por cualquier duda, consultá en persona en el local.</p>;
  return (
    <p>
      Para ver o borrar tus datos, o por cualquier duda, escribí a <a href={`mailto:${email}`}>{email}</a>.
    </p>
  );
};

const WhatIsKept = (): JSX.Element => (
  <PrivacyPart title="Qué datos se guardan">
    <ul>
      <li>
        <b>Tu correo y tu nombre de Google</b>: el correo, para saber quién entra; el nombre, para decirles a
        los demás a quién pedirle un permiso que les falta y quién hizo cada venta. De tu cuenta de Google no
        se pide nada más: ni contactos, ni fotos, ni archivos.
      </li>
      <li>
        <b>Tus roles</b>: qué podés ver y hacer en el sistema.
      </li>
      <li>
        <b>Tus sesiones</b>: si entraste desde el celular o la compu, y hasta cuándo vale la sesión.
      </li>
      <li>
        <b>Tu huella no se guarda</b>: queda en tu celular. El celular solo le confirma al sistema que fuiste
        vos, con una llave de acceso.
      </li>
      <li>
        <b>Los datos del negocio</b>: productos, precios, ventas, caja, compras, pedidos, proveedores y los
        clientes con cuenta corriente (nombre, CUIT y deuda).
      </li>
      <li>
        <b>Fotos</b>: de productos, de remitos, facturas y comprobantes, y las capturas que se mandan en
        Sugerencias.
      </li>
    </ul>
  </PrivacyPart>
);

const WhoSeesIt = ({ contact }: PrivacyTextProps): JSX.Element => (
  <PrivacyPart title="Con quién se comparte">
    <ul>
      <li>
        {isPayrollOpen()
          ? "Con Google, para entrar y para llevar los correos con los recibos de sueldo."
          : "Con Google, para entrar."}
      </li>
      <li>
        También con Google, si tocás el micrófono para buscar un producto por voz: Chrome le manda lo que
        decís para pasarlo a texto. El sistema no recibe ni guarda ese audio.
      </li>
      <PhotosRead contact={contact} />
      <li>
        Si no se puede leer la lista de precios de un proveedor y se pide un lector nuevo, se publica una
        muestra anónima de esa lista: algunos productos con los números cambiados, y los nombres, teléfonos,
        correos y CUIT reemplazados por datos inventados.
      </li>
    </ul>
    <p>Nada se vende ni se usa para publicidad.</p>
  </PrivacyPart>
);

const WhereAndHowLong = (): JSX.Element => (
  <PrivacyPart title="Dónde se guardan y por cuánto tiempo">
    <ul>
      <li>Todo se guarda en un servidor de Ferrebress en Oracle Cloud, en Brasil.</li>
      <li>Antes de cada actualización se guarda una copia en el mismo servidor.</li>
      <li>
        Si se recupera una copia, lo que había antes queda guardado en el mismo servidor, con sus fotos y
        documentos, hasta que quien administra el sistema lo borra.
      </li>
      <li>
        El sistema guarda copias de seguridad de su base de datos (clientes, ventas, precios y demás datos del
        negocio y, si el negocio lo elige, también las fotos, los documentos leídos, las planillas y las
        capturas de Sugerencias) en el Google Drive del negocio. Las copias se guardan un tiempo y después se
        borran solas; una por año se guarda 10 años, por las obligaciones de conservación de registros. Si
        pedís que se borren tus datos, se borran del sistema; en las copias de seguridad pueden quedar hasta
        que esas copias venzan.
      </li>
      <li>Las ventas, los movimientos de stock y los precios se guardan siempre.</li>
      <li>
        Las fotos de remitos, facturas, hojas del cuaderno y comprobantes se borran del sistema apenas se
        confirma o se descarta lo que dicen. Algunas, hasta 20, pueden haber quedado guardadas como ejemplo
        para comparar servicios que las lean: las ve solo quien administra el sistema, que las puede borrar.
      </li>
      {import.meta.env.VITE_OFFLINE === "1" && (
        <li>
          Si en la compu se corta internet, las ventas que hacés quedan guardadas en ese navegador, cifradas,
          hasta que vuelve internet y entrás ahí con tu cuenta. Si salís antes de que se manden, siguen
          guardadas. Si te quitan el permiso para entrar, ya no se mandan: quedan ahí, cifradas, hasta que las
          saca alguien que puede resolver anomalías, sin ver qué ventas son ni de quién. Mientras tu sesión
          está abierta, también queda cifrado lo necesario para seguir vendiendo: tu nombre, tu correo, tus
          permisos y los medios de pago; eso se borra cuando salís.
        </li>
      )}
      <li>La sesión dura hasta 30 días en el celular y hasta 7 días en la compu.</li>
      <li>
        Si a alguien le quitan el permiso, ya no puede entrar: se cierran sus sesiones y se borran su llave de
        acceso, sus roles, sus colores y animaciones, y sus atajos. Su nombre y su correo quedan junto a lo
        que hizo, por ejemplo una venta.
      </li>
    </ul>
  </PrivacyPart>
);

export const PrivacyText = ({ contact }: PrivacyTextProps): JSX.Element => (
  <div class={styles.text}>
    <h1>Privacidad</h1>
    <p class={styles.lead}>
      Ferrebress es el sistema interno de una ferretería: solo entran las personas del local que tienen
      permiso. La ferretería es la responsable de los datos.
    </p>
    <p class={styles.date}>Última actualización: {updated}</p>
    <WhatIsKept />
    <WhoSeesIt contact={contact} />
    <WhereAndHowLong />
    <ActivityLog />
    <Salaries />
    <PrivacyPart title="Cookies">
      <p>
        Solo las necesarias para entrar y mantener la sesión abierta. La compu o el celular también recuerdan
        tus preferencias (modo claro u oscuro, colores y animaciones). No hay publicidad ni herramientas de
        seguimiento.
      </p>
      <p>
        Cuando salís, en este navegador quedan tus preferencias, si el celular tiene tu huella registrada y
        unas marcas internas, para reconocer si después entra otra persona. No muestran tu nombre ni tu
        correo, y no alcanzan para entrar.
        {import.meta.env.VITE_OFFLINE === "1" &&
          " Si quedaron ventas sin mandar, también quedan ahí, cifradas."}
      </p>
    </PrivacyPart>
    <PrivacyPart title="Tus datos">
      <Contact contact={contact} />
    </PrivacyPart>
  </div>
);
