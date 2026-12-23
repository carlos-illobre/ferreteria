// CU-01 RF-US-13 RF-US-14
// «Conocer más»: what Ferrebress does, for whoever does not know it yet.
import type { JSX } from "preact";
import { Icon, type IconName } from "@modules/ui-kit/client/ui/index";
import { PublicDemoLink } from "./PublicDemoLink";
import styles from "./PhoneMore.module.css";

type Feature = [IconName, string, string];

// lineamientos «Ingreso en el celular» [OK]: only what the MVP does, without «?».
const dayToDay: Feature[] = [
  ["shopping-cart", "Vender", "Buscás o escaneás el producto y cobrás con el precio sugerido."],
  ["file-text", "Precios al día", "Cargás la lista del proveedor y los precios se recalculan."],
  ["package", "Stock", "Lo que se vende baja; lo que se compra, sube. Lo contás de a poco."],
];
const phoneAndComputer: Feature[] = [
  ["scan-barcode", "Lector de códigos", "La cámara de la compu o del celular lee los códigos de barras."],
  ["camera", "Fotos de remitos", "Sacás la foto del remito o la factura del proveedor."],
  ["fingerprint", "Con tu huella", "Entrás en el celular, y en la compu escaneando su código."],
];

const Group = ({ title, items }: { title: string; items: Feature[] }): JSX.Element => (
  <>
    <h2 class={styles.head}>{title}</h2>
    <ul class={styles.list}>
      {items.map(([icon, name, text]) => (
        <li key={name}>
          <span class={styles.tile}>
            <Icon name={icon} />
          </span>
          <span>
            <b>{name}</b>
            <small>{text}</small>
          </span>
        </li>
      ))}
    </ul>
  </>
);

export interface PhoneMoreProps {
  onBack: () => void;
}

export const PhoneMore = ({ onBack }: PhoneMoreProps): JSX.Element => (
  <section class={styles.more} aria-label="Conocer más">
    <Group title="Para el día a día" items={dayToDay} />
    <Group title="El celular y la compu" items={phoneAndComputer} />
    <p class={styles.note}>Cada venta registra si fue con factura A o B.</p>
    <button type="button" class={styles.up} onClick={onBack}>
      <Icon name="chevron-up" size="s" />
      Volver a entrar
    </button>
    <div class={styles.links}>
      <PublicDemoLink class={styles.privacy} />
      {/* RF-US-13: public, without a session. */}
      <a class={styles.privacy} href={`${import.meta.env.BASE_URL}privacidad`}>
        Privacidad
      </a>
    </div>
  </section>
);
