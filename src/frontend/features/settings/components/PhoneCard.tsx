import type { JSX } from "preact";
import type { LinkedPhone } from "@shared/settings/types";
import { Card, CardBody, Help, Notice, Pill, Tile } from "@lib/ui/index";
import styles from "./PhoneCard.module.css";
import text from "./settingsText.module.css";

export interface PhoneCardProps {
  phone: LinkedPhone | null;
}

const help = (
  <Help title="Usar el celular con la computadora" width={340}>
    <p>
      Con el celular podés <b>escanear códigos de barras</b> y <b>sacar fotos de remitos</b> para la
      computadora.
    </p>
    <p>Abrí Ferrebress en el celular con la misma cuenta y aparece acá solo.</p>
    <p>
      Para entrar en la computadora sin escribir, escaneá el QR de la pantalla de ingreso y poné la huella.
    </p>
  </Help>
);

const Linked = ({ phone }: { phone: LinkedPhone }): JSX.Element => (
  <>
    <div class={styles.pair}>
      <Tile icon="smartphone" tone="action" iconSize="l" class={styles.pulse} />
      <Tile icon="laptop" iconSize="l" />
      <div>
        <div class={text.row}>Celular conectado</div>
        <div class={text.quiet}>{`Celular de ${phone.owner} · ${phone.lastSeen}`}</div>
      </div>
    </div>
    <div class={styles.pills}>
      <Pill tone="success" icon="scan-barcode">
        Escanea para esta computadora
      </Pill>
      <Pill tone="success" icon="camera">
        Saca fotos de remitos
      </Pill>
    </div>
  </>
);

const NotLinked = (): JSX.Element => (
  <>
    <div class={styles.device}>
      <Tile icon="smartphone" tone="muted" class={styles.big} />
      <div class={text.grow}>
        <div class={text.row}>Sin celular conectado</div>
        <div class={text.quiet}>Abrí Ferrebress en el celular con tu cuenta y aparece acá.</div>
      </div>
    </div>
    <div class={styles.deskOnly}>
      <Notice tone="info" icon="info">
        Sin el celular, se escanea y se sacan las fotos con la cámara de la computadora.
      </Notice>
    </div>
  </>
);

// RF-US-06: the phone signed in with the same user works as this computer's reader and camera.
export const PhoneCard = ({ phone }: PhoneCardProps): JSX.Element => (
  <Card title="Celular" help={help}>
    <CardBody>{phone ? <Linked phone={phone} /> : <NotLinked />}</CardBody>
  </Card>
);
