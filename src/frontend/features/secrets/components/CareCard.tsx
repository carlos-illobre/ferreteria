// ADR-0049 §3 and «Lo que se pierde»: how the keys are looked after, in plain words, next to them.
import type { JSX } from "preact";
import { Card, Icon, type IconName } from "@modules/ui-kit/client/ui/index";
import styles from "./CareCard.module.css";

const cares: [IconName, string, string][] = [
  ["eye-off", "Nunca se muestran", "Ni enteras ni en parte: solo el día en que se cargaron."],
  [
    "shield-check",
    "Se prueban antes de guardar",
    "Si el servicio no la acepta, no se guarda y se dice por qué.",
  ],
  ["fingerprint", "Confirmás que sos vos", "Con la huella de tu celular, también cuando estás en la compu."],
  [
    "triangle-alert",
    "Todos se enteran",
    "Cada cambio queda avisado arriba, para todos los que pueden verlas.",
  ],
  [
    "archive",
    "No van en las copias",
    "Después de restaurar una copia en otra máquina hay que cargarlas de nuevo.",
  ],
];

export const CareCard = (): JSX.Element => (
  <Card title="Cómo se cuidan" isPop delay={80}>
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
  </Card>
);
