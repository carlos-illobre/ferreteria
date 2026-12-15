// CU-13 RF-CO-02
import type { JSX } from "preact";
import { formatThousands } from "@lib/format/formatThousands";
import type { DeliveryPhoto } from "../mocks/deliveryPhoto";
import styles from "./Paper.module.css";

export interface PaperProps {
  photo: DeliveryPhoto;
  // While it is read, a light runs over it.
  isReading?: boolean;
}

const Head = ({ photo }: { photo: DeliveryPhoto }): JSX.Element => (
  <div class={styles.head}>
    <div>
      <div class={styles.company}>{photo.company}</div>
      <div>{photo.tagline}</div>
    </div>
    <span class={styles.letter}>{photo.letter}</span>
    <div class={styles.right}>
      <b>{photo.kind}</b>
      <br />
      {`Nº ${photo.number}`}
      <br />
      {photo.date}
    </div>
  </div>
);

const Lines = ({ photo }: { photo: DeliveryPhoto }): JSX.Element => (
  <table class={styles.table}>
    <thead>
      <tr>
        <th>Cant.</th>
        <th>Descripción</th>
        <th class={styles.right}>P. unit.</th>
      </tr>
    </thead>
    <tbody>
      {photo.lines.map((line, index) => (
        <tr key={index}>
          <td>{line.quantity}</td>
          <td>{line.readText}</td>
          <td class={styles.right}>{formatThousands(line.price)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

// The photo of the delivery note (simulated until the real camera: docs/ux/maqueta paperHtml).
export const Paper = ({ photo, isReading }: PaperProps): JSX.Element => (
  <div class={styles.paper}>
    <Head photo={photo} />
    <div class={styles.meta}>
      {photo.facts.map((fact) => (
        <span key={fact}>{fact}</span>
      ))}
    </div>
    <Lines photo={photo} />
    <div class={styles.sign}>
      <span>
        Recibió: <span class={styles.scribble}>{photo.signedBy}</span>
      </span>
      <span>{photo.page}</span>
    </div>
    {isReading && <div class={styles.scanline} />}
  </div>
);
