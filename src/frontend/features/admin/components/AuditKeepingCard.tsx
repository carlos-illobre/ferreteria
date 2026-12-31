// CU-21 RF-AU-15 RF-AU-16 ADR-0050 §7: how long the activity is kept and how often the record checks itself, only
// with «Actividad»: both numbers in a line, and «Actualizar» to set them. Years lowered and waiting say from when.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Button, Help } from "@modules/ui-kit/client/ui/index";
import { CardSection } from "@domain/CardSection/CardSection";
import { getAuditKeeping } from "../api";
import type { AuditKeeping } from "@shared/audit/keepingTypes";
import { AuditKeepingDialog } from "./AuditKeepingDialog";
import styles from "./AuditKeepingCard.module.css";

const KeepingHelp = (): JSX.Element => (
  <Help title="Cuánto se guarda la actividad" width={340}>
    <p>
      La <b>actividad</b> es lo que hizo cada persona en la aplicación. <b>Se guarda</b> los años que elijas:
      lo más viejo se borra solo.
    </p>
    <p>
      Si bajás los años, <b>rige a los 7 días</b>: hasta entonces podés volver atrás sin perder nada, y todos
      los que ven la actividad reciben un aviso.
    </p>
    <p>
      <b>Se revisa cada</b>: cada cuántos días el sistema revisa solo que nadie haya cambiado el registro.
    </p>
  </Help>
);

const Keeping = ({ loaded }: { loaded: AuditKeeping }): JSX.Element => {
  const [data, setData] = useState(loaded);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <CardSection title="Actividad" help={<KeepingHelp />}>
      <div class={styles.line}>
        <div class={styles.fact}>
          <span class={styles.label}>Se guarda</span>
          <span class={styles.value}>{`${data.years.value} años`}</span>
        </div>
        <div class={styles.fact}>
          <span class={styles.label}>Se revisa cada</span>
          <span class={styles.value}>{`${data.checkDays.value} días`}</span>
        </div>
        <Button variant="soft" size="sm" icon="pencil" class={styles.change} onClick={() => setIsOpen(true)}>
          Actualizar
        </Button>
      </div>
      {data.lowering && <div class={styles.lowering}>{`Rige desde el ${data.lowering.from}`}</div>}
      {isOpen && (
        <AuditKeepingDialog
          data={data}
          onSaved={(saved) => {
            setData(saved);
            setIsOpen(false);
          }}
          onStale={() => {
            setIsOpen(false);
            void getAuditKeeping().then((fresh) => fresh && setData(fresh));
          }}
          onClose={() => setIsOpen(false)}
        />
      )}
    </CardSection>
  );
};

export const AuditKeepingCard = (): JSX.Element | null => {
  const loaded = useLoaded(getAuditKeeping);
  return loaded ? <Keeping loaded={loaded} /> : null;
};
