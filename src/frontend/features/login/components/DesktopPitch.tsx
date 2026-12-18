// CU-01
// The promise on the dark side: logo, title, what the system is and what it does, and the motto.
import type { CSSProperties, JSX } from "preact";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import styles from "./DesktopPitch.module.css";

const delay = (ms: number): CSSProperties => ({ "--d": `${ms}ms` });

// lineamientos «Ingreso en la computadora» [SI]: only what the MVP does (RF-VE, RF-PR, RF-US).
const points: [number, JSX.Element, string, string][] = [
  [
    240,
    <>
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="17" cy="20" r="1.4" />
      <path d="M2.5 3.5h2.6l2.4 11.2a1.8 1.8 0 0 0 1.8 1.4h8a1.8 1.8 0 0 0 1.8-1.4L21 8H6" />
    </>,
    "Buscás o escaneás el producto",
    "y cobrás con el precio sugerido.",
  ],
  [
    300,
    <>
      <path d="M14 2.5H7a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-12z" />
      <path d="M14 2.5v5h5M9 12.5h6M9 16.5h6" />
    </>,
    "Cargás la lista del proveedor",
    "y los precios se recalculan.",
  ],
  [
    360,
    <>
      <path d="M20.5 7.5 12 3 3.5 7.5v9L12 21l8.5-4.5z" />
      <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
    </>,
    "Lo que se vende baja del stock;",
    "lo que se compra, sube.",
  ],
];

const Points = (): JSX.Element => (
  <ul class={styles.points}>
    {points.map(([ms, icon, first, second]) => (
      <li key={ms} class={styles.enter} style={delay(ms)}>
        <span class={styles.tile}>
          <svg viewBox="0 0 24 24">{icon}</svg>
        </span>
        <span>
          {first}
          <br />
          {second}
        </span>
      </li>
    ))}
  </ul>
);

const Heading = (): JSX.Element => (
  <>
    <p class={`${styles.eyebrow} ${styles.enter}`} style={delay(60)}>
      EL SISTEMA DEL MOSTRADOR
    </p>
    <h1 class={`${styles.title} ${styles.enter}`} style={delay(120)}>
      Precios al día,
      <br />
      ventas y stock
      <br />
      <em>de la ferretería.</em>
    </h1>
    <p class={`${styles.lead} ${styles.enter}`} style={delay(180)}>
      Ferrebress es el sistema del mostrador: se usa desde el celular y desde la computadora, con los mismos
      datos.
    </p>
  </>
);

export const DesktopPitch = (): JSX.Element => (
  <>
    <img class={`${styles.logo} ${styles.enter}`} src={logoDark} alt="Ferrebress" />
    <Heading />
    <Points />
    <svg
      class={styles.arrow}
      viewBox="0 0 122 70"
      fill="none"
      stroke-width="2.4"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <path d="M4 62C40 66 80 58 112 10" />
      <path d="M96 12 113 8 114 26" />
    </svg>
    <p class={`${styles.motto} ${styles.enter}`} style={delay(420)}>
      <span>Del cuaderno</span>
      <span>a la compu</span>
      <span>y al celular</span>
    </p>
  </>
);
