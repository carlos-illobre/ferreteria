// CU-01
// RF-US-02: the phone reads the computer's code (with its camera here, or the link another camera opened) and puts the
// fingerprint over which computer asked for it (ADR-0031 §4 step 2): it goes in. RF-US-29: or it confirms a change on a
// computer already in, and then it asks first, in other words: whoever has a stolen session could show its code to them.
// Without a session or a fingerprint, it says what is missing and goes on.
import type { ComponentChildren, JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button, Empty, Facts, Overlay } from "@modules/ui-kit/client/ui/index";
import type { CodeComputer } from "@modules/signin/shared/types";
import { isCodeSimulated } from "../api";
import { computerLink } from "../computerLink";
import { CodeCamera } from "./CodeCamera";
import { scanLookOf, type ScanLook } from "./scanLook";
import { useComputerScan, type ComputerScan } from "./useComputerScan";
import styles from "./ComputerScanSheet.module.css";
import text from "@modules/ui-kit/client/theme/text.module.css";

export interface ComputerScanSheetProps {
  // The code the link brought; without one, the camera reads it.
  code?: string | null;
  onClose: () => void;
  // This phone is in too, having let a computer in; inside the app it stays where it is.
  onIn: () => void;
}

// With sample data no camera opens: the sample code is read after a moment.
const SimulatedAim = ({ onCode }: { onCode: (text: string) => void }): JSX.Element => {
  useEffect(() => onCode(computerLink.of("sample-code-of-22-char")), []);
  return (
    <Empty key="aim" icon="scan-line" iconSize="xl" badgeMotion="pulse" isEntering>
      <div class={text.quiet}>El que aparece en la pantalla de la compu</div>
    </Empty>
  );
};

const unknown = "No se sabe";

// What the server knows of the computer: no place (that would take a third party), only whether it shares the
// phone's network.
const Computer = ({ computer }: { computer: CodeComputer }): JSX.Element => (
  <Facts
    class={styles.computer}
    rows={[
      ["Navegador", computer.browser ?? unknown],
      ["Sistema", computer.system ?? unknown],
      ["Lo pidió", `a las ${computer.askedAt}`],
      [
        "Red",
        computer.isSameNetwork ? (
          "La del celular"
        ) : (
          <span class={styles.isElsewhere}>Otra, no la del celular</span>
        ),
      ],
    ]}
  />
);

const Message = ({ look, children }: { look: ScanLook; children?: ComponentChildren }): JSX.Element => (
  <Empty key={look.title} icon={look.icon} iconSize="xl" title={look.title} isEntering>
    <div class={text.quiet}>{look.says}</div>
    {children}
  </Empty>
);

const Reading = (): JSX.Element => (
  <Empty key="reading" icon="monitor-smartphone" iconSize="xl" badgeMotion="pulse" isEntering>
    <div class={text.quiet}>Mirando qué compu lo pide…</div>
  </Empty>
);

// The computer that asks, shown over every step but going to Google, which is about this phone.
const computerOver = ({ step, computer }: ComputerScan): CodeComputer | null =>
  step === "google" ? null : computer;

// Aiming (the sample code with sample data) or opening the link; then what comes next, over the computer that asks.
const Step = ({ scan, isLinked }: { scan: ComputerScan; isLinked: boolean }): JSX.Element => {
  const look = scanLookOf(scan);
  const Aim = isCodeSimulated ? SimulatedAim : CodeCamera;
  if (!look) return isLinked ? <Reading /> : <Aim onCode={scan.read} />;
  const computer = computerOver(scan);
  return <Message look={look}>{computer && <Computer computer={computer} />}</Message>;
};

const Foot = ({ scan }: { scan: ComputerScan }): JSX.Element => {
  const look = scanLookOf(scan);
  return (
    <>
      {look?.button && (
        <Button
          variant="primary"
          size="lg"
          isBlock
          icon={look.icon === "log-in" ? "log-in" : "fingerprint"}
          isBusy={scan.isBusy}
          onClick={scan.go}
        >
          {look.button}
        </Button>
      )}
      <Button variant="plain" isBlock onClick={scan.cancel}>
        {scan.step === "check" ? "No, cancelar" : "Cancelar"}
      </Button>
    </>
  );
};

const firstTitle = (code: string | null): string => (code ? "Entrar en la compu" : "Apuntá al código");

export const ComputerScanSheet = ({ code = null, onClose, onIn }: ComputerScanSheetProps): JSX.Element => {
  const scan = useComputerScan(code, { onClose, onIn });
  const look = scanLookOf(scan);
  return (
    <Overlay
      title={look?.sheetTitle ?? firstTitle(code)}
      icon="qr-code"
      foot={<Foot scan={scan} />}
      isFootStacked={Boolean(look?.button)}
      onClose={scan.cancel}
    >
      <Step scan={scan} isLinked={code !== null} />
    </Overlay>
  );
};
