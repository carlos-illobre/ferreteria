// RF-CF-16 RF-US-13 ADR-0049 §4: «Datos públicos», with «Parámetros»: the email Privacidad shows. Not a secret: it
// shows as it is. It waits for «Guardar cambios» with the parameters, checked by its shared rule. The GitHub project
// of the readers' requests is in Claves de servicios, next to its key (S3 SRV-2).
import type { JSX } from "preact";
import { ErrorText, Input, LinkButton, Setting } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { PUBLIC_PROBLEM } from "../adminProblems";
import { boxIds } from "../boxIds";
import { isPublicValid } from "../publicDataSignals";
import { useAdmin } from "../useAdmin";
import { textLimits } from "@shared/bounds/textLimits";
import type { SummaryPiece } from "../paramSummary";
import { ParamFold, type ParamFoldProps } from "./ParamFold";
import styles from "./PublicDataBlock.module.css";

const ID = "contactEmail";
const NAME = "Correo de Privacidad";

const detailOf = (typed: string): string =>
  typed
    ? "El que muestra la página Privacidad para hacer consultas"
    : "Sin cargar: Privacidad dice que se pregunte en el local";

const ContactEmail = (): JSX.Element => {
  const admin = useAdmin();
  const typed = admin.typedPublic.value[ID];
  const isValid = isPublicValid(ID, typed);
  const isChanged = admin.changedPublic.value.includes(ID);
  return (
    <Setting
      name={NAME}
      detail={detailOf(typed)}
      control={
        <span class={styles.box}>
          <Input
            id={boxIds.publicData(ID)}
            value={typed}
            label={NAME}
            maxLength={textLimits.publicValue}
            placeholder="consultas@ejemplo.com"
            isInvalid={!isValid}
            onInput={(text) => admin.typePublic(ID, text)}
          />
          {/* Under the box: what appears while typing does not push it away. */}
          {!isValid && <ErrorText id={`${boxIds.publicData(ID)}-problem`}>{PUBLIC_PROBLEM}</ErrorText>}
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
    <p class={styles.link}>
      Las claves y el proyecto de GitHub de los pedidos van en{" "}
      <LinkButton onClick={() => navigate("/secrets")}>Claves de servicios</LinkButton>.
    </p>
  );
};

const usePieces = (): SummaryPiece[] => {
  const admin = useAdmin();
  const typed = admin.typedPublic.value[ID];
  const changed = admin.changedPublic.value.includes(ID) ? "changed" : "same";
  const state = isPublicValid(ID, typed) ? changed : "invalid";
  return [{ id: ID, label: NAME, value: typed || "sin cargar", state }];
};

export const PublicDataBlock = (fold: Pick<ParamFoldProps, "isOpen" | "onToggle">): JSX.Element => {
  const pieces = usePieces();
  return (
    <ParamFold
      {...fold}
      id="public"
      name="Datos públicos"
      desc="Se ven fuera de la aplicación. No son claves: se muestran tal cual."
      pieces={pieces}
      changed={pieces.filter(({ state }) => state === "changed").length}
      invalid={pieces.filter(({ state }) => state === "invalid").length}
    >
      <ContactEmail />
      <SecretsLink />
    </ParamFold>
  );
};
