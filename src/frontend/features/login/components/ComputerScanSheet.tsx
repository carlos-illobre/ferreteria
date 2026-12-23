// CU-01
// RF-US-02: the phone reads the computer's code with its camera; then it shows which computer asked for it and its
// owner says it is theirs (ADR-0031 §4 step 2); the fingerprint lets the computer in.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button, Empty, Facts, Overlay } from "@modules/ui-kit/client/ui/index";
import type { CodeComputer } from "@modules/signin/shared/types";
import { isCodeSimulated } from "../api";
import { CodeCamera } from "./CodeCamera";
import { useComputerScan, type ComputerScan } from "./useComputerScan";
import styles from "./ComputerScanSheet.module.css";
import text from "@modules/ui-kit/client/theme/text.module.css";

export interface ComputerScanSheetProps {
  onClose: () => void;
}

// With sample data no camera opens: the sample code is read after a moment.
const SimulatedAim = ({ onCode }: { onCode: (code: string) => void }): JSX.Element => {
  useEffect(() => onCode("sample"), []);
  return (
    <Empty key="aim" icon="scan-line" iconSize="xl" badgeMotion="pulse" isEntering>
      <div class={text.quiet}>El que aparece en la pantalla de la compu</div>
    </Empty>
  );
};

const unknown = "No se sabe";

// What the server knows of the computer: no place (that would take a third party), only whether it shares the
// phone's network.
const Check = ({ computer }: { computer: CodeComputer }): JSX.Element => {
  const network = computer.isSameNetwork ? (
    "La del celular"
  ) : (
    <span class={styles.isElsewhere}>Otra, no la del celular</span>
  );
  return (
    <Empty key="check" icon="monitor-smartphone" iconSize="xl" title="¿Sos vos en esa compu?" isEntering>
      <div class={text.quiet}>
        Seguí solo si estás frente a esa compu. Si alguien te pasó el código, cancelá.
      </div>
      <Facts
        class={styles.computer}
        rows={[
          ["Navegador", computer.browser ?? unknown],
          ["Sistema", computer.system ?? unknown],
          ["Pidió entrar", `a las ${computer.askedAt}`],
          ["Red", network],
        ]}
      />
    </Empty>
  );
};

const Fingerprint = (): JSX.Element => (
  <Empty key="read" icon="fingerprint" iconSize="xl" title="Código leído" badgeMotion="pulse" isEntering>
    <div class={text.quiet}>Poné la huella para que la compu entre</div>
  </Empty>
);

// Aiming (the sample code with sample data), checking the computer, putting the fingerprint.
const Step = ({ scan }: { scan: ComputerScan }): JSX.Element => {
  const Aim = isCodeSimulated ? SimulatedAim : CodeCamera;
  if (scan.step === "fingerprint") return <Fingerprint />;
  return scan.computer ? <Check computer={scan.computer} /> : <Aim onCode={scan.read} />;
};

const Foot = ({ scan, onClose }: { scan: ComputerScan; onClose: () => void }): JSX.Element =>
  scan.step === "check" ? (
    <>
      <Button variant="primary" size="lg" isBlock icon="fingerprint" onClick={scan.confirm}>
        Sí, soy yo
      </Button>
      <Button variant="plain" isBlock onClick={onClose}>
        No, cancelar
      </Button>
    </>
  ) : (
    <Button variant="plain" isBlock onClick={onClose}>
      Cancelar
    </Button>
  );

export const ComputerScanSheet = ({ onClose }: ComputerScanSheetProps): JSX.Element => {
  const scan = useComputerScan(onClose);
  return (
    <Overlay
      title={scan.step === "check" ? "Confirmá la compu" : "Apuntá al código"}
      icon="qr-code"
      foot={<Foot scan={scan} onClose={onClose} />}
      isFootStacked={scan.step === "check"}
      onClose={onClose}
    >
      <Step scan={scan} />
    </Overlay>
  );
};
