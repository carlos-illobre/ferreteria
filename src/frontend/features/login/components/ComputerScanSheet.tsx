// CU-01
// RF-US-02: the phone reads the computer's code with its camera; then it shows which computer asked for it and its
// owner says it is theirs (ADR-0031 §4 step 2); the fingerprint lets the computer in. RF-US-29: or it confirms a change
// on a computer already in, and it says so in other words: whoever has a stolen session could show its code to them.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button, Empty, Facts, Overlay, type IconName } from "@modules/ui-kit/client/ui/index";
import type { CodeComputer, CodePurpose } from "@modules/signin/shared/types";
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

interface CheckLook {
  sheetTitle: string;
  icon: IconName;
  title: string;
  warning: string;
  asked: string;
  yes: string;
  fingerprint: string;
}

const looks: Record<CodePurpose, CheckLook> = {
  enter: {
    sheetTitle: "Confirmá la compu",
    icon: "monitor-smartphone",
    title: "¿Sos vos en esa compu?",
    warning: "Seguí solo si estás frente a esa compu. Si alguien te pasó el código, cancelá.",
    asked: "Pidió entrar",
    yes: "Sí, soy yo",
    fingerprint: "Poné la huella para que la compu entre",
  },
  confirm: {
    sheetTitle: "Confirmá el cambio",
    icon: "shield-check",
    title: "¿Estás haciendo un cambio en esa compu?",
    warning:
      "Esa compu ya está con tu cuenta y quiere hacer un cambio importante. Si no lo pediste vos recién, o alguien te mostró el código, cancelá.",
    asked: "Lo pidió",
    yes: "Sí, lo pedí yo",
    fingerprint: "Poné la huella para confirmar el cambio",
  },
};

// What the server knows of the computer: no place (that would take a third party), only whether it shares the
// phone's network.
const Check = ({ computer }: { computer: CodeComputer }): JSX.Element => {
  const look = looks[computer.purpose];
  const network = computer.isSameNetwork ? (
    "La del celular"
  ) : (
    <span class={styles.isElsewhere}>Otra, no la del celular</span>
  );
  return (
    <Empty key="check" icon={look.icon} iconSize="xl" title={look.title} isEntering>
      <div class={text.quiet}>{look.warning}</div>
      <Facts
        class={styles.computer}
        rows={[
          ["Navegador", computer.browser ?? unknown],
          ["Sistema", computer.system ?? unknown],
          [look.asked, `a las ${computer.askedAt}`],
          ["Red", network],
        ]}
      />
    </Empty>
  );
};

const Fingerprint = ({ purpose }: { purpose: CodePurpose }): JSX.Element => (
  <Empty key="read" icon="fingerprint" iconSize="xl" title="Código leído" badgeMotion="pulse" isEntering>
    <div class={text.quiet}>{looks[purpose].fingerprint}</div>
  </Empty>
);

const purposeOf = ({ computer }: ComputerScan): CodePurpose => computer?.purpose ?? "enter";

// Aiming (the sample code with sample data), checking the computer, putting the fingerprint.
const Step = ({ scan }: { scan: ComputerScan }): JSX.Element => {
  const Aim = isCodeSimulated ? SimulatedAim : CodeCamera;
  if (scan.step === "fingerprint") return <Fingerprint purpose={purposeOf(scan)} />;
  return scan.computer ? <Check computer={scan.computer} /> : <Aim onCode={scan.read} />;
};

const Foot = ({ scan }: { scan: ComputerScan }): JSX.Element =>
  scan.step === "check" ? (
    <>
      <Button variant="primary" size="lg" isBlock icon="fingerprint" onClick={scan.confirm}>
        {looks[purposeOf(scan)].yes}
      </Button>
      <Button variant="plain" isBlock onClick={scan.cancel}>
        No, cancelar
      </Button>
    </>
  ) : (
    <Button variant="plain" isBlock onClick={scan.cancel}>
      Cancelar
    </Button>
  );

export const ComputerScanSheet = ({ onClose }: ComputerScanSheetProps): JSX.Element => {
  const scan = useComputerScan(onClose);
  return (
    <Overlay
      title={scan.step === "check" ? looks[purposeOf(scan)].sheetTitle : "Apuntá al código"}
      icon="qr-code"
      foot={<Foot scan={scan} />}
      isFootStacked={scan.step === "check"}
      onClose={scan.cancel}
    >
      <Step scan={scan} />
    </Overlay>
  );
};
