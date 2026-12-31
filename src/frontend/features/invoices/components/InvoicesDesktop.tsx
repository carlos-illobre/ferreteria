// CU-15 RF-CO-04 RF-RE-03
import type { JSX } from "preact";
import { Columns, Help, Toolbar, type ViewChoice } from "@modules/ui-kit/client/ui/index";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import { useShown } from "../useShown";
import { InvoiceFilters } from "./InvoiceFilters";
import { InvoicesBoard } from "./InvoicesBoard";
import { InvoicesEmpty } from "./InvoicesEmpty";
import { InvoiceStats } from "./InvoiceStats";
import { InvoicesTable } from "./InvoicesTable";
import { OwedSide } from "./OwedSide";
import styles from "./InvoicesDesktop.module.css";

const InvoicesHelp = (): JSX.Element => (
  <Help title="Facturas de proveedores" width={360}>
    <p>
      Las facturas de lo que se compra para vender: es el <b>costo de la mercadería</b>. Los costos fijos
      (alquiler, sueldos, servicios, impuestos) van en <b>Costos fijos</b>.
    </p>
    {isUnread() ? (
      <p>
        A cada factura se le saca una <b>foto</b>. Las fotos todavía no se leen solas: el proveedor, el
        número, el total y el vencimiento se cargan mirando la foto.
      </p>
    ) : (
      <p>
        Las facturas no se tipean: se les saca una <b>foto</b>, la aplicación lee el proveedor, el número, el
        total y el vencimiento, y vos revisás que esté bien.
      </p>
    )}
    <p>
      La factura que viene con la mercadería se carga al <b>recibirla</b>, en Recepción, y aparece acá sola.
      Las que llegan aparte se fotografían desde acá.
    </p>
    <p>
      Una factura anotada como «Todavía no» queda en <b>Para pagar</b> hasta que la pagues: ese día tocá{" "}
      <b>Marcar pagada</b> en su renglón y pasa a <b>Pagadas</b> con la fecha de hoy. Si le sacás la foto
      cuando ya está pagada, elegí <b>Ya está pagada</b> y poné el día en que se pagó.
    </p>
  </Help>
);

const ListPane = (): JSX.Element => {
  const shown = useShown();
  return (
    <>
      <Toolbar data-view-pane>
        <InvoiceFilters />
        <InvoicesHelp />
      </Toolbar>
      <div class={styles.list} data-view-pane>
        {shown.length ? <InvoicesTable shown={shown} /> : <InvoicesEmpty />}
      </div>
    </>
  );
};

// The totals and the invoices (a list, or a board by state) on the left; what is owed to each supplier
// and «Fotografiar una factura» on the right.
export const InvoicesDesktop = ({ view }: { view: ViewChoice }): JSX.Element => (
  <Columns
    side={<OwedSide />}
    sideWidth="clamp(300px, 24vw, 340px)"
    canStack
    gap="s5"
    mainRows="auto auto minmax(0, 1fr)"
  >
    <InvoiceStats />
    {view === "board" ? (
      <div class={styles.board} data-view-pane>
        <InvoicesBoard />
      </div>
    ) : (
      <ListPane />
    )}
  </Columns>
);
