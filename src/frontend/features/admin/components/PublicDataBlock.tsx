// RF-CF-16 RF-US-13 ADR-0049 §4: «Datos públicos», with «Parámetros»: the email Privacidad shows. Not a secret: it
// shows as it is. It waits for «Guardar cambios» with the parameters, checked by its shared rule. The GitHub project
// of the readers' requests is in Claves de servicios, next to its key (S3 SRV-2).
import type { JSX } from "preact";
import { ErrorText, Input, LinkButton, Setting } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { CardSection } from "@domain/CardSection/CardSection";
import { PUBLIC_PROBLEM } from "../adminProblems";
import { boxIds } from "../boxIds";
import { isPublicValid } from "../publicDataSignals";
import { useAdmin } from "../useAdmin";
import { textLimits } from "@shared/bounds/textLimits";
import styles from "./PublicDataBlock.module.css";

const ID = "contactEmail";
const NAME = "Correo de Privacidad";

const Detail = (): JSX.Element => {
  const typed = useAdmin().typedPublic.value[ID];
  return (
    <>
      {typed
        ? "El que muestra la página Privacidad para hacer consultas"
        : "Sin cargar: Privacidad dice que se pregunte en el local"}
      {!isPublicValid(ID, typed) && (
        <ErrorText id={`${boxIds.publicData(ID)}-problem`}>{PUBLIC_PROBLEM}</ErrorText>
      )}
    </>
  );
};

const ContactEmail = (): JSX.Element => {
  const admin = useAdmin();
  const typed = admin.typedPublic.value[ID];
  const isChanged = admin.changedPublic.value.includes(ID);
  return (
    <Setting
      name={NAME}
      detail={<Detail />}
      control={
        <span class={styles.box}>
          <Input
            id={boxIds.publicData(ID)}
            value={typed}
            label={NAME}
            maxLength={textLimits.publicValue}
            placeholder="consultas@ejemplo.com"
            isInvalid={!isPublicValid(ID, typed)}
            onInput={(text) => admin.typePublic(ID, text)}
          />
        </span>
      }
      class={`${styles.row} ${isChanged ? styles.isChanged : ""}`}
    />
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
  <CardSection
    title="Datos públicos"
    desc={
      <>
        Se ven fuera de la aplicación. No son claves: se muestran tal cual.
        <SecretsLink />
      </>
    }
  >
    <ContactEmail />
  </CardSection>
);
