// CU-16 CU-11 RF-RE-02
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { formatMoney } from "@lib/format/formatMoney";
import { Button, CountUp, Help, Meter, useViewport } from "@lib/ui/index";
import { useReports } from "../useReports";
import text from "./reportsText.module.css";
import styles from "./InventoryCard.module.css";

const InventoryHelp = (): JSX.Element => (
  <Help title="El avance del inventario" width={340}>
    <p>
      Mide cuánto de lo que <b>más se vende</b> ya está contado. Así sabés si el stock que muestra el sistema
      es confiable.
    </p>
    <p>Contar primero lo que más se vende hace subir este número rápido.</p>
  </Help>
);

const Share = ({ value }: { value: number }): JSX.Element => (
  <b class={styles.number}>
    <CountUp value={value} isPlain suffix="%" />
  </b>
);

const CountButton = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <Button variant="plain" size="sm" onClick={() => navigate("/count")}>
      Contar
    </Button>
  );
};

const PhoneInventory = (): JSX.Element => {
  const today = useReports().data.today;
  return (
    <div class={styles.stack}>
      <div class={styles.row}>
        <span class={styles.title}>Inventario</span>
        <Share value={today.countedShare} />
      </div>
      <Meter value={today.countedShare} label="Inventario" />
      <div class={styles.row}>
        <span class={`${text.quieter} ${styles.grow}`}>
          {`De lo vendido en 30 días, ya contado · ${today.countedProducts} productos · `}
          <span class={text.num}>{formatMoney(today.countedValue)}</span>
        </span>
        <CountButton />
      </div>
    </div>
  );
};

// How much of what sells most is already counted, so the stock shown can be trusted (CU-11).
export const InventoryCard = (): JSX.Element => {
  const today = useReports().data.today;
  if (useViewport().isPhone.value) return <PhoneInventory />;
  return (
    <div class={styles.stack}>
      <div class={styles.row}>
        <h2 class={styles.title}>Inventario</h2>
        <InventoryHelp />
      </div>
      <div class={`${styles.row} ${styles.apart}`}>
        <span class={text.quiet}>De lo vendido en los últimos 30 días, ya contado</span>
        <Share value={today.countedShare} />
      </div>
      <Meter value={today.countedShare} size="lg" label="Inventario" />
      <div class={`${styles.row} ${styles.apart}`}>
        <span class={text.quieter}>
          {`${today.countedProducts} productos contados · `}
          <span class={text.num}>{formatMoney(today.countedValue)}</span> contado
        </span>
        <CountButton />
      </div>
    </div>
  );
};
