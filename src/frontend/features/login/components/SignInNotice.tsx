// CU-01
// Who can come in; after a denied account, the same place says so in red and stays (lineamientos [OK]).
import type { JSX } from "preact";
import styles from "./SignInCard.module.css";

export const SignInNotice = ({ denials }: { denials: number }): JSX.Element => (
  <div key={denials} class={`${styles.notice} ${denials ? styles.isDenied : ""}`} role="status">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 7.5v5.5M12 16.3v.2" />
    </svg>
    {denials ? (
      <span>
        <b>Esa cuenta no está autorizada</b>Pedile a alguien del negocio que agregue tu correo y probá de
        nuevo.
      </span>
    ) : (
      <span>
        Solo entran las cuentas de Google autorizadas. Si es tu primera vez, pedile a alguien del negocio que
        agregue tu correo.
      </span>
    )}
  </div>
);
