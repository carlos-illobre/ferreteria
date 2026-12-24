// RF-US-29 RF-US-33: the computer has no fingerprint, so who acts confirms with the one on their phone: the code to
// read with it, how it went, and what to do first if there is no fingerprint registered yet.
import type { JSX } from "preact";
import type { IconName } from "@modules/ui-kit/client/ui/index";
import { Button, Empty } from "@modules/ui-kit/client/ui/index";
import type { CodeEnd } from "@features/login/components/useComputerCode";
import { securityLimits } from "@shared/security/securityLimits";
import { session } from "../session";
import { CodeScan } from "./CodeScan";
import { useConfirmCode, type ConfirmCodeShown } from "./useConfirmCode";
import styles from "./ConfirmLayer.module.css";

const READ = (
  <>
    En el celular, abrí Ferrebress y tocá <b>«Escanear código QR»</b> (también está en «Más»).
  </>
);
const steps = [READ, "Apuntá a este código y poné la huella. Esta pantalla sigue sola."];

const firstSteps = (email: string): JSX.Element[] => [
  <>
    En el celular, abrí Ferrebress y entrá con Google, con <b>{email}</b>
  </>,
  <>
    Tocá <b>«Registrar la huella»</b>: se puede hasta {securityLimits.freshProofMinutes} minutos después de
    entrar.
  </>,
  <>
    Tocá <b>«Más»</b> y <b>«Escanear código QR»</b>, y apuntá a este código.
  </>,
];

const Asking = ({ code }: { code: ConfirmCodeShown }): JSX.Element => (
  <>
    <h2 class={styles.title}>Confirmá que sos vos</h2>
    <p class={styles.sub}>
      {code.hasFingerprint
        ? "Este cambio se confirma con la huella de tu celular."
        : "Este cambio se confirma con la huella de tu celular. Registrala primero: es una sola vez."}
    </p>
    <CodeScan
      qr={code}
      label="Código para confirmar"
      steps={code.hasFingerprint ? steps : firstSteps(session.user.email)}
    />
  </>
);

const Approved = (): JSX.Element => (
  <Empty icon="shield-check" iconSize="xl" title="Listo, sos vos" badgeMotion="pop" isEntering>
    <p class={styles.sub}>Seguimos con el cambio.</p>
  </Empty>
);

const ends: Record<CodeEnd, { icon: IconName; title: string; text: () => string }> = {
  refused: {
    icon: "shield-x",
    title: "En el celular pusiste que no",
    text: () => "El cambio no se hizo. Si querés hacerlo, pedí otro código.",
  },
  otherAccount: {
    icon: "user-x",
    title: "Ese celular tiene otra cuenta",
    text: () => `Escaneá el código con el celular donde entraste con ${session.user.email}.`,
  },
  expired: {
    icon: "hourglass",
    title: "Se pasó el tiempo",
    text: () => "El celular leyó el código, pero faltó la huella. Pedí otro código y probá de nuevo.",
  },
};

const Ended = ({ end, onAgain }: { end: CodeEnd; onAgain: () => void }): JSX.Element => {
  const { icon, title, text } = ends[end];
  return (
    <>
      <Empty key={end} icon={icon} iconSize="xl" title={title} badgeMotion="pop" isEntering>
        <p class={styles.sub}>{text()}</p>
      </Empty>
      <Button variant="primary" icon="qr-code" onClick={onAgain}>
        Pedir otro código
      </Button>
    </>
  );
};

export const ConfirmByPhone = ({ onCancel }: { onCancel: () => void }): JSX.Element => {
  const code = useConfirmCode();
  if (code.isApproved)
    return (
      <div class={styles.card}>
        <Approved />
      </div>
    );
  return (
    <div class={styles.card}>
      {code.end ? <Ended end={code.end} onAgain={code.renew} /> : <Asking code={code} />}
      <Button variant="plain" onClick={onCancel}>
        Cancelar
      </Button>
    </div>
  );
};
