// RF-CF-16 RF-US-13 ADR-0049 §4: «Datos públicos», with «Parámetros»: the email Privacidad shows. Not a secret: it
// shows as it is. It waits for «Guardar cambios» with the parameters, checked by its shared rule. The GitHub project
// of the readers' requests is in Claves de servicios, next to its key (S3 SRV-2).
import type { JSX } from "preact";
import { ErrorText, Input, LinkButton } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import type { AdminPublicId } from "@shared/admin/publicSettings";
import { isPublicValid } from "../publicDataSignals";
import { useAdmin } from "../useAdmin";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./PublicDataBlock.module.css";

export const PUBLIC_GROUP = { id: "public", name: "Datos públicos" };

interface PublicFieldProps {
  id: AdminPublicId;
  name: string;
  desc: string;
  placeholder: string;
  empty: string;
  problem: string;
}

const PublicField = (props: PublicFieldProps): JSX.Element => {
  const admin = useAdmin();
  const typed = admin.typedPublic.value[props.id];
  const isValid = isPublicValid(props.id, typed);
  const isChanged = typed !== admin.savedPublic.value[props.id];
  return (
    <div class={`${styles.cell} ${isChanged ? styles.isChanged : ""}`}>
      <span class={styles.name}>{props.name}</span>
      <span class={styles.desc}>{props.desc}</span>
      <div class={styles.foot}>
        <Input
          value={typed}
          label={props.name}
          maxLength={textLimits.publicValue}
          placeholder={props.placeholder}
          isInvalid={!isValid}
          onInput={(text) => admin.typePublic(props.id, text)}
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
      Las claves y el proyecto de GitHub de los pedidos van en{" "}
      <LinkButton onClick={() => navigate("/secrets")}>Claves de servicios</LinkButton>.
    </>
  );
};

export const PublicDataBlock = (): JSX.Element => (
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
        id="contactEmail"
        name="Correo de Privacidad"
        desc="El que muestra la página Privacidad para hacer consultas"
        placeholder="consultas@ejemplo.com"
        empty="Sin cargar: Privacidad dice que se pregunte en el local"
        problem="Tiene que ser un correo, como consultas@ejemplo.com"
      />
    </div>
  </div>
);
