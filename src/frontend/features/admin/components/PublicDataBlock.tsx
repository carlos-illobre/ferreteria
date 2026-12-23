// RF-CF-16 RF-US-13 RF-LP-02 ADR-0049 §4: «Datos públicos», with «Parámetros»: the email Privacidad shows and the
// GitHub project the readers' requests go to. Not secrets: they show as they are. T2 joins them to «Guardar cambios».
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useLoaded } from "@lib/store/useLoaded";
import { ErrorText, Input, LinkButton } from "@lib/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { getPublicData } from "../api";
import type { PublicData } from "../publicData";
import styles from "./PublicDataBlock.module.css";

export const PUBLIC_GROUP = { id: "public", name: "Datos públicos" };

// The values, once loaded; null while the server sends none.
export const usePublicData = (): PublicData | null | undefined =>
  useLoaded(getPublicData, [], { isBeforePaint: true });

interface PublicFieldProps {
  name: string;
  desc: string;
  saved: string;
  placeholder: string;
  empty: string;
  problem: string;
  isValid: (value: string) => boolean;
}

const PublicField = (props: PublicFieldProps): JSX.Element => {
  const [typed, setTyped] = useState(props.saved);
  const isValid = typed === "" || props.isValid(typed);
  const isChanged = typed !== props.saved;
  return (
    <div class={`${styles.cell} ${isChanged ? styles.isChanged : ""}`}>
      <span class={styles.name}>{props.name}</span>
      <span class={styles.desc}>{props.desc}</span>
      <div class={styles.foot}>
        <Input
          value={typed}
          label={props.name}
          placeholder={props.placeholder}
          isInvalid={!isValid}
          onInput={setTyped}
        />
        {!typed && <span class={styles.empty}>{props.empty}</span>}
        {!isValid && <ErrorText>{props.problem}</ErrorText>}
      </div>
    </div>
  );
};

const SecretsLink = (): JSX.Element | null => {
  const navigate = useNavigate();
  if (!canDo("secrets.manage")) return null;
  return (
    <>
      {" "}
      Las claves van en <LinkButton onClick={() => navigate("/secrets")}>Claves de servicios</LinkButton>.
    </>
  );
};

export const PublicDataBlock = ({ data }: { data: PublicData }): JSX.Element => (
  <div class={styles.group}>
    <div class={styles.head}>
      <span class={styles.title}>Datos que se ven fuera de la aplicación</span>
      <span class={styles.lead}>
        No son claves: se muestran tal cual.
        <SecretsLink />
      </span>
    </div>
    <div class={styles.cells}>
      <PublicField
        name="Correo de Privacidad"
        desc="El que muestra la página Privacidad para hacer consultas"
        saved={data.contactEmail}
        placeholder="consultas@ejemplo.com"
        empty="Sin cargar: Privacidad dice que se pregunte en el local"
        problem="Tiene que ser un correo, como consultas@ejemplo.com"
        isValid={(value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)}
      />
      <PublicField
        name="Proyecto de GitHub de los pedidos"
        desc="Donde se anotan los pedidos de lector de planillas nuevas"
        saved={data.issuesRepo}
        placeholder="dueño/nombre"
        empty="Sin cargar: no se pueden pedir lectores"
        problem="Tiene que ser dueño/nombre, como ferreteria/pedidos"
        isValid={(value) => /^[\w.-]+\/[\w.-]+$/.test(value)}
      />
    </div>
  </div>
);
