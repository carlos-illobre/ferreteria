// ADR-0049 §3 and «Lo que se pierde»: how the keys are looked after, in plain words: in the «?» of their card on the
// computer, in a card of its own on the phone.
import type { JSX } from "preact";
import { Icon, type IconName } from "@modules/ui-kit/client/ui/index";
import styles from "./CareList.module.css";

const cares: [IconName, string, string][] = [
  [
    "eye-off",
    "Nunca se muestran enteras",
    "Solo el día en que se cargaron y, de la que lee las fotos, sus últimos 4 caracteres.",
  ],
  [
    "shield-check",
    "Se prueban antes de guardar",
    "Si el servicio no la acepta, no se guarda y se dice por qué.",
  ],
  ["fingerprint", "Confirmás que sos vos", "Con la huella de tu celular, también cuando estás en la compu."],
  [
    "triangle-alert",
    "Todos se enteran",
    "Cada cambio queda avisado en esta pantalla, para todos los que pueden verlas.",
  ],
  [
    "archive",
    "No van en las copias",
    "Después de restaurar una copia en otra máquina hay que cargarlas de nuevo.",
  ],
];

export const CareList = (): JSX.Element => (
  <ul class={styles.list}>
    {cares.map(([icon, title, detail]) => (
      <li key={title} class={styles.care}>
        <Icon name={icon} class={styles.icon} />
        <span class={styles.text}>
          <b>{title}</b>
          <span class={styles.detail}>{detail}</span>
        </span>
      </li>
    ))}
  </ul>
);
